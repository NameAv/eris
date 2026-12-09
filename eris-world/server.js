// Eris World's server: keeps Eris living 24/7, saves her to disk, serves the 3D town and
// tells every open browser what she's doing. Plain Node, no framework.
//
//   node server.js            then open http://localhost:8080
//
// Settings (environment variables): PORT, HOST, ERIS_MODEL, ERIS_TICK_SECONDS, ERIS_DATA,
// ERIS_OFFLINE=1 (never call Claude). See README.md.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { newMind, upgrade, step, catchUp, visit, publicView, log } from "./public/mind.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

export function localHour(now) {
  const d = new Date(now);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

/** The town's day number: days since 1970 by this computer's calendar. */
export function localDay(now) {
  return Math.floor((now - new Date(now).getTimezoneOffset() * 60e3) / 86400e3);
}

/** Everything that keeps her alive. Clock and brain can be swapped out for tests. */
export function createWorld({
  file = process.env.ERIS_DATA || path.join(here, "data", "eris.json"),
  tickSeconds = Number(process.env.ERIS_TICK_SECONDS) || 90,
  brain = null,
  clock = () => Date.now(),
  hourOf = localHour,
  dayOf = localDay,
  logger = console,
} = {}) {
  let mind = load(file, clock(), logger);
  let timer = null, busy = false, offlineUntil = 0, stopped = false;
  const listeners = new Set();

  // Claude when it works; after a failure, the offline brain for ten minutes
  const guarded = fn => fn && (async arg => {
    if (clock() < offlineUntil) throw new Error("resting");
    try { return await fn(arg); }
    catch (err) {
      offlineUntil = clock() + 10 * 60e3;
      logger.warn?.(`[brain] ${err?.message || err}. Offline brain for 10 minutes.`);
      throw err;
    }
  });
  const think = guarded(brain?.think), reflect = guarded(brain?.reflect);

  const view = () => { const now = clock(); return { ...publicView(mind, now), hour: hourOf(now), day: dayOf(now), live: true }; };

  function changed() {
    save(file, mind, logger);
    const data = JSON.stringify(view());
    for (const send of listeners) send(data);
  }

  async function tick() {
    if (busy || stopped) return;
    busy = true;
    try {
      const now = clock();
      // the server was off, or the computer asleep: she lived through it all the same
      if (now - (mind.lastSeen ?? now) > 30 * 60e3) {
        const line = await catchUp(mind, { to: now, hourAt: hourOf, dayAt: dayOf });
        if (line) logger.info?.(`[eris] ${line}`);
      }
      const result = await step(mind, { now, hour: hourOf(now), day: dayOf(now), dtHours: (now - (mind.lastSeen ?? now)) / 3600e3 }, { think, reflect });
      if (!result.skipped) logger.info?.(`[eris] ${mind.place}${mind.walk ? ` -> ${mind.walk.to}` : ""}: ${mind.thought}`);
      changed();
    } catch (err) {
      logger.error?.("[eris] tick failed", err);
    } finally {
      busy = false;
      schedule();
    }
  }

  function schedule(ms) {
    if (stopped) return;
    clearTimeout(timer);
    if (ms === undefined) {
      const now = clock();
      ms = mind.walk ? Math.max(500, mind.walk.end - now + 500)
        : mind.asleep ? 5 * 60e3
        : tickSeconds * 1000;
    }
    timer = setTimeout(tick, ms);
  }

  return {
    get mind() { return mind; },
    tick,
    start() { schedule(1500); },
    stop() { stopped = true; clearTimeout(timer); },
    view,
    visit(req) {
      const r = visit(mind, req, clock());
      if (r.ok) {
        changed();
        // she reacts soon if she's there to notice (or it's loud, or a gift)
        if (!busy && !mind.walk) schedule(4000);
      }
      return r;
    },
    listen(send) { listeners.add(send); return () => listeners.delete(send); },
  };
}

function load(file, now, logger) {
  try {
    const m = JSON.parse(fs.readFileSync(file, "utf8"));
    if (m && m.v >= 1) return upgrade(m);
  } catch (err) {
    if (err.code !== "ENOENT") logger.warn?.(`[eris] couldn't read ${file} (${err.message}); starting fresh`);
  }
  const m = newMind(now);
  log(m, now, "thought", "Eris moved into the Red House.");
  return m;
}

function save(file, mind, logger) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + ".tmp", JSON.stringify(mind));
    fs.renameSync(file + ".tmp", file);           // never a half-written file
  } catch (err) {
    logger.error?.(`[eris] couldn't save: ${err.message}`);
  }
}

// ---------- HTTP ----------

export function createHttp(world, { visitGapMs = 15000, clock = () => Date.now() } = {}) {
  const lastVisit = new Map();

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    try {
      if (url.pathname === "/api/state" && req.method === "GET") return json(res, 200, world.view());

      if (url.pathname === "/api/stream" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
        const send = data => res.write(`data: ${data}\n\n`);
        send(JSON.stringify(world.view()));
        const off = world.listen(send);
        const beat = setInterval(() => res.write(": beat\n\n"), 25000);
        req.on("close", () => { off(); clearInterval(beat); });
        return;
      }

      if (url.pathname === "/api/visit" && req.method === "POST") {
        const who = req.socket.remoteAddress || "?";
        const now = clock();
        if (now - (lastVisit.get(who) || 0) < visitGapMs) return json(res, 429, { ok: false, error: "Give it a few seconds before the next one." });
        const body = await readBody(req, 2048);
        let data;
        try { data = JSON.parse(body); } catch { return json(res, 400, { ok: false, error: "That didn't make sense." }); }
        const r = world.visit(data || {});
        if (r.ok) lastVisit.set(who, now);
        if (lastVisit.size > 5000) lastVisit.clear();
        return json(res, r.ok ? 200 : 400, r);
      }

      if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { ok: false });
      return serveFile(url.pathname, res);
    } catch (err) {
      if (!res.headersSent) json(res, err.status || 500, { ok: false, error: err.status ? err.message : "Something went wrong." });
    }
  });
}

function json(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => {
      size += c.length;
      if (size > limit) reject(Object.assign(new Error("That's too long."), { status: 413 }));   // the rest is read and dropped
      else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function serveFile(pathname, res) {
  const rel = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
  const full = path.normalize(path.join(PUBLIC, rel));
  if (!full.startsWith(PUBLIC + path.sep)) return json(res, 404, { ok: false });
  fs.readFile(full, (err, buf) => {
    if (err) return json(res, 404, { ok: false });
    res.writeHead(200, { "Content-Type": TYPES[path.extname(full)] || "application/octet-stream" });
    res.end(buf);
  });
}

// ---------- start ----------

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let brain = null;
  if (process.env.ERIS_OFFLINE !== "1") {
    try {
      const { makeBrain, MODEL } = await import("./brain.js");
      brain = makeBrain();
      console.log(`[eris] thinking with ${MODEL}`);
    } catch (err) {
      console.log(`[eris] no Claude (${err.message}); using her offline brain`);
    }
  }
  const world = createWorld({ brain });
  const port = Number(process.env.PORT) || 8080;
  const host = process.env.HOST || "127.0.0.1";
  createHttp(world).listen(port, host, () => console.log(`[eris] Eris World is open at http://${host === "0.0.0.0" ? "localhost" : host}:${port}`));
  world.start();
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { world.stop(); process.exit(0); });
}
