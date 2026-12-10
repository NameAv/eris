// The page: connects to Eris's server if there is one (live: the same Eris for everyone),
// otherwise runs her mind right here in the browser (demo: her own town clock, faster).

import { createTown } from "./town.js";
import * as Mind from "./mind.js";
import { PLACES, PLACE, OFFERINGS, TOWN } from "./world.js";
import { dayNumber, weatherAt } from "./days.js";

const WEATHER_WORD = { clear: "Clear", cloudy: "Cloudy", rain: "Rain", snow: "Snow", fog: "Fog", wind: "Windy" };

const $ = id => document.getElementById(id);
const DEMO_KEY = "eris-world-demo-v1";
const DEMO_SPEED = 60;                 // demo: one real second is one town minute
const TOWN_HOUR_MS = 3600e3 / DEMO_SPEED;

let view = null, receivedAt = 0, offset = 0, mode = "connecting";
let tab = "feed", picked = "plaza", act = null;

const town = createTown($("town"), { onPick: id => { openVisit(id); town.focus(id); syncFollow(); } });
if (/[?&]debug\b/.test(location.search)) window.erisTown = town;

// ---------- live or demo ----------

async function connect() {
  try {
    const r = await fetch("api/state", { cache: "no-store" });
    const v = r.ok && (r.headers.get("content-type") || "").includes("json") ? await r.json() : null;
    if (!v?.live) throw new Error("no server");
    mode = "live"; receive(v);
    const es = new EventSource("api/stream");
    es.onmessage = e => receive(JSON.parse(e.data));
    es.onerror = () => setMode("live", "Reconnecting");
    es.onopen = () => setMode("live", "Live");
    setMode("live", "Live");
  } catch {
    startDemo();
  }
}

function receive(v) {
  view = v; receivedAt = Date.now(); offset = v.now - Date.now();
  town.setState(v);
  render();
}

function setMode(m, label) {
  mode = m;
  $("mode").className = "pill" + (m === "live" ? " live" : "");
  $("mode").lastElementChild.textContent = label;
}

// --- demo: her mind runs in this tab ---
// The town clock is anchored at a real moment (demoAt) and runs DEMO_SPEED times faster.
let dm, demoHour = 8, demoDay = dayNumber(), demoAt = Date.now(), lastStep = 0, sample = null, claudeOn = false, claudeRestUntil = 0, busy = false;

function demoClock(t = Date.now()) {
  const h = demoHour + (t - demoAt) / TOWN_HOUR_MS;
  return { hour: ((h % 24) + 24) % 24, day: demoDay + Math.floor(h / 24) };
}

async function startDemo() {
  setMode("demo", "Demo");
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_KEY));
    if (saved?.mind?.v >= 1) {
      dm = Mind.upgrade(saved.mind); demoHour = saved.hour; demoAt = saved.at ?? dm.lastSeen ?? Date.now();
      demoDay = saved.day > 10000 ? saved.day : dayNumber();            // older saves counted days from 0
    }
  } catch {}
  if (!dm) {
    dm = Mind.newMind(Date.now());
    Object.assign(dm, { asleep: false, pose: "stand", energy: 0.95, mood: 0.4, feeling: "curious", activity: "stepping out of the Red House", thought: "New town, new everything. Let's go and have opinions." });
    Mind.log(dm, Date.now(), "thought", dm.thought);
  }
  await catchUpDemo();
  publishDemo();
  setInterval(demoTick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) demoTick(); });
  // a real Claude mind, if this page is allowed to ask Claude (claude.ai artifacts)
  window.claude?.use?.("sample").then(s => { if (s) { sample = s; $("claude").style.display = ""; } }).catch(() => {});
}

// the town kept going while this page was closed (or asleep in a background tab)
async function catchUpDemo() {
  const now = Date.now();
  if (now - (dm.lastSeen ?? now) < 2 * TOWN_HOUR_MS) return;
  busy = true;
  try { await Mind.catchUp(dm, { to: now, hourAt: t => demoClock(t).hour, dayAt: t => demoClock(t).day, msPerTownHour: TOWN_HOUR_MS }); }
  finally { busy = false; }
  lastStep = now;
}

async function demoTick() {
  const now = Date.now();
  const gap = claudeOn ? 12000 : 5000;
  if (now - lastStep < gap || busy) return publishDemo(false);
  await catchUpDemo();
  busy = true;
  const dtHours = (now - (dm.lastSeen ?? now)) / TOWN_HOUR_MS;
  lastStep = now;
  try {
    const useClaude = claudeOn && sample && now > claudeRestUntil;
    const c = demoClock(now);
    await Mind.step(dm, { now, hour: c.hour, day: c.day, dtHours }, useClaude ? { think: claudeThink, reflect: claudeReflect } : {});
  } finally { busy = false; }
  publishDemo();
}

function publishDemo(save = true) {
  const now = Date.now();
  const c = demoClock(now);
  receive({ ...Mind.publicView(dm, now), hour: c.hour, day: c.day, live: false });
  if (save) try { localStorage.setItem(DEMO_KEY, JSON.stringify({ mind: dm, hour: c.hour, day: c.day, at: now })); } catch {}
}

async function askClaude(prompt, schema) {
  try {
    return await sample.json(`${Mind.SYSTEM}\n\n${prompt}\n\nAnswer with one JSON object matching this JSON schema, and nothing else:\n${JSON.stringify(schema)}`, { modelTier: "quick" });
  } catch (err) {
    if (err?.code === "not_granted") { claudeOn = false; sample = null; $("claude").style.display = "none"; }
    claudeRestUntil = Date.now() + (err?.code === "rate_limited" ? 120e3 : 30e3);
    throw err;
  }
}
const claudeThink = p => askClaude(Mind.promptFor(p), Mind.DECISION_SCHEMA);
const claudeReflect = prompt => askClaude(prompt, Mind.REFLECT_SCHEMA);

$("claude").addEventListener("click", () => {
  claudeOn = !claudeOn;
  $("claude").setAttribute("aria-pressed", claudeOn);
  setMode("demo", claudeOn ? "Demo · Claude mind" : "Demo");
  if (claudeOn) lastStep = 0;
});

// ---------- drawing ----------

function frame(ms) {
  requestAnimationFrame(frame);
  if (!view) return;
  const now = Date.now() + offset;
  let hour, day;
  if (mode === "live") { const h = view.hour + (Date.now() - receivedAt) / 3600e3; hour = h % 24; day = view.day + Math.floor(h / 24); }
  else ({ hour, day } = demoClock());
  town.frame(ms / 1000, { pos: Mind.position(view, now), hour, day, now });
  placeBubble();
  const w = Number.isFinite(day) ? weatherAt(day, hour) : null;
  $("clock").textContent = `${TOWN} · ${fmtHour(hour)}${w ? ` · ${WEATHER_WORD[w.kind]} ${w.temp}°` : ""} · Day ${view.days + 1}`;
}
requestAnimationFrame(frame);

function fmtHour(h) {
  h = ((h % 24) + 24) % 24;
  return `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
}

function placeBubble() {
  const b = $("bubble");
  const p = town.headOnScreen();
  b.style.left = `${Math.max(100, Math.min(innerWidth - 100, p.x))}px`;
  b.style.top = `${Math.max(90, p.y)}px`;
  b.style.visibility = p.behind ? "hidden" : "visible";
}

function render() {
  const v = view;
  $("feeling").textContent = v.asleep ? "Asleep" : v.feeling || "…";
  const going = v.walk && v.walk.from !== v.walk.to;
  $("doing").textContent = going ? `Walking to ${PLACE[v.walk.to].name}` : `${capital(v.activity)} · ${PLACE[v.walk ? v.walk.to : v.place].name}`;
  $("mood").firstElementChild.style.width = `${Math.round((v.mood + 1) * 50)}%`;
  $("energy").firstElementChild.style.width = `${Math.round(v.energy * 100)}%`;

  // the bubble: something she said just now, otherwise what she's thinking
  const lastSay = [...v.feed].reverse().find(f => f.kind === "say");
  const saying = lastSay && v.said && v.now - lastSay.t < 20000;
  const b = $("bubble");
  b.className = saying ? "say" : "think";
  b.textContent = v.asleep ? "Zzz…" : saying ? v.said : v.thought;
  b.style.opacity = 1;

  const list = $("list");
  list.replaceChildren();
  if (tab === "feed") {
    for (const f of [...v.feed].reverse()) {
      const p = el("p", f.kind === "plan" && f.text.startsWith("Ticked off") ? "plan tick" : f.kind);
      if (mode === "live") p.append(el("span", "t", clockOf(f.t)));
      p.append(f.text);
      list.append(p);
    }
  } else if (tab === "today") {
    renderToday(list, v);
  } else if (tab === "likes") {
    list.append(el("p", "self", v.self));
    if (!v.likes.length && !v.dislikes.length) list.append(el("p", "empty", "She hasn't made up her mind about anything yet. Give her something."));
    if (v.likes.length) { list.append(el("p", "t", "Likes")); list.append(chips(v.likes, "like")); }
    if (v.dislikes.length) { list.append(el("p", "t", "Not keen on")); list.append(chips(v.dislikes, "dis")); }
    renderThings(list, v);
  } else {
    if (!v.journal.length) list.append(el("p", "empty", "Her journal's still empty. She writes in it when she goes to bed."));
    for (const j of [...v.journal].reverse()) {
      list.append(el("p", "t", `Day ${j.day}`));
      list.append(el("p", "", j.text));
    }
  }
  renderWaiting();
  if ($("visit").classList.contains("open")) renderHere(false);
}

// what she wants to do today, ticked off as she goes
function renderToday(list, v) {
  const items = v.plans?.day === view.day ? v.plans.items : [];
  list.append(el("p", "t", "Today she wants to…"));
  if (!items.length) list.append(el("p", "empty", v.asleep ? "She'll make her plans when she wakes up." : "She hasn't made any plans yet today."));
  for (const i of items) {
    const row = el("div", `todo${i.done ? " done" : ""}`);
    row.append(el("i"), el("span", "", capital(i.text)));
    if (i.place && !i.done) row.lastChild.append(el("small", "", PLACE[i.place].name));
    list.append(row);
  }
  if (items.length && items.every(i => i.done)) list.append(el("p", "empty", "All done. She's very pleased with herself."));
}

// her things: what's on her windowsill, what she's carrying, what she's left for someone
function renderThings(list, v) {
  const things = v.things || [], at = k => things.filter(t => t.at === k);
  const sill = at("sill"), drawer = at("drawer"), carrying = [...at("hands"), ...at("spare")], left = at("left");
  if (!things.length) return;
  if (sill.length) { list.append(el("p", "t", "On her windowsill")); list.append(chips(sill.map(t => [t.name]), "mine")); }
  if (drawer.length) list.append(el("p", "empty", `And ${drawer.length} more in her drawer.`));
  if (carrying.length) list.append(el("p", "", `Carrying ${listOf(carrying.map(t => t.name))}.`));
  for (const t of left) list.append(el("p", "empty", `She left ${t.name} at ${PLACE[t.place].name} for someone who'll love it more.`));
}
const listOf = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;

function chips(items, cls) {
  const d = el("div", "chips");
  for (const [thing] of items) d.append(el("span", `chip ${cls}`, thing));
  return d;
}

function clockOf(t) {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const capital = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";

const TABS = ["feed", "today", "likes", "journal"];
for (const t of TABS) {
  $(`tab-${t}`).addEventListener("click", () => {
    tab = t;
    for (const u of TABS) $(`tab-${u}`).setAttribute("aria-selected", u === t);
    if (view) render();
  });
}
const toggleMind = () => {
  if (innerWidth > 600) return;
  const closed = $("mind").classList.toggle("closed");
  $("mindHead").setAttribute("aria-expanded", !closed);
};
$("mindHead").addEventListener("click", toggleMind);
$("mindHead").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleMind(); } });
if (innerWidth <= 600) $("mind").classList.add("closed");

// ---------- following ----------

function syncFollow() { $("follow").setAttribute("aria-pressed", town.following); }
$("follow").addEventListener("click", () => { town.follow(); syncFollow(); });
$("town").addEventListener("pointerdown", () => setTimeout(syncFollow, 50));

// ---------- visiting ----------

function openVisit(id = picked) {
  picked = id; act = null;
  $("visit").classList.add("open");
  renderVisit();
}
$("visitBtn").addEventListener("click", () => $("visit").classList.contains("open") ? $("visit").classList.remove("open") : openVisit(view?.walk ? view.walk.to : view?.place || picked));
$("closeVisit").addEventListener("click", () => { $("visit").classList.remove("open"); town.follow(); syncFollow(); });

function renderVisit() {
  const ps = $("places"); ps.replaceChildren();
  for (const p of PLACES) {
    const b = el("button", "", p.name);
    b.setAttribute("aria-pressed", p.id === picked);
    b.addEventListener("click", () => { picked = p.id; act = null; town.focus(p.id); syncFollow(); renderVisit(); });
    ps.append(b);
  }
  renderHere();
  const acts = $("acts"); acts.replaceChildren();
  for (const a of PLACE[picked].actions) {
    const b = el("button", "", a.label);
    b.setAttribute("aria-pressed", act?.id === a.id);
    b.addEventListener("click", () => {
      if (a.text) { act = a; renderVisit(); $("text").focus(); }
      else send({ place: picked, action: a.id });
    });
    acts.append(b);
  }
  $("textForm").hidden = !act;
  if (act) $("text").placeholder = placeholderFor(act.id);
  renderWaiting();
}

// what's on the noticeboard at the place you picked: her note, and anything she's left there
let hereKey = "";
function renderHere(force = true) {
  const note = (view?.notes || []).find(n => n.place === picked);
  const left = (view?.things || []).find(t => t.at === "left" && t.place === picked);
  const key = JSON.stringify([picked, note?.id, left?.id]);
  if (!force && key === hereKey) return;
  hereKey = key;
  const here = $("here"); here.replaceChildren();
  if (note) {
    const card = el("div", "pinned");
    card.append(el("b", "", "A note from Eris, pinned here"), note.text);
    here.append(card);
  }
  if (left) {
    const row = el("div", "leftthing");
    row.append(el("span", "", `Eris left ${left.name} here for whoever wants it.`));
    const b = el("button", "btn main", "Take it");
    b.addEventListener("click", () => send({ take: left.id }));
    row.append(b);
    here.append(row);
  }
}

function placeholderFor(id) {
  return { note: "What does the note say?", coin: "What do you wish for?", tea: "What drink?", song: "Which song?", book: "Which book?", seed: "A seed of what?", star: "Point it at…", boat: "Write on the boat…", score: "Your initials and score", claw: "What prize?" }[id] || "A few words…";
}

function renderWaiting() {
  const w = view?.waiting?.[picked];
  $("about").textContent = w ? `${w} thing${w > 1 ? "s" : ""} waiting for her at ${PLACE[picked].name}.` : "She can't see you. She'll only find what you leave when she's there.";
}

const gifts = $("gifts");
for (const g of OFFERINGS) {
  const b = el("button", "chip", g);
  b.style.cursor = "pointer";
  b.addEventListener("click", () => send({ offering: g }));
  gifts.append(b);
}
$("textForm").addEventListener("submit", e => { e.preventDefault(); if (act) send({ place: picked, action: act.id, text: $("text").value }); });
$("giftForm").addEventListener("submit", e => { e.preventDefault(); send({ offering: $("gift").value }); });

async function send(req) {
  const msg = $("msg");
  let r;
  if (mode === "live") {
    try {
      const res = await fetch("api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
      r = await res.json();
    } catch { r = { ok: false, error: "Couldn't reach the town. Try again." }; }
  } else {
    r = Mind.visit(dm, req, Date.now());
    if (r.ok) { lastStep = Math.min(lastStep, Date.now() - 3500); publishDemo(); }
  }
  msg.textContent = r.ok ? (req.take !== undefined ? "It's yours now. She'll see it's gone next time she's here." : req.offering ? "She'll find it in her hands." : "Done. She'll notice when she's there.") : r.error;
  if (r.ok) { $("text").value = ""; $("gift").value = ""; act = null; renderVisit(); }
  setTimeout(() => { if (msg.textContent) msg.textContent = ""; }, 5000);
}

connect();
