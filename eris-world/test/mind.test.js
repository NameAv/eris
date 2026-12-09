import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Mind from "../public/mind.js";
import { PLACES, PLACE, SPOT, SPOT_IDS, LAKE, HILL, PLAZA_RING, BELL_TOWER, HUB, route, along, routeLength, spotPose, groundHeight, defaultSpot, toWorld } from "../public/world.js";
import { createWorld, createHttp } from "../server.js";
import * as Days from "../public/days.js";

const H = 3600e3;
const quiet = { info() {}, warn() {}, error() {} };

function awake(now = 0) {
  const m = Mind.newMind(now);
  Object.assign(m, { asleep: false, pose: "stand", energy: 0.9 });
  return m;
}

const near = (a, b, d = 0.01) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

test("routes go spot to spot, out of the door and through the plaza", () => {
  const pts = route("home-step", "pier-end");
  const start = spotPose("home-step"), end = spotPose("pier-end");
  assert.ok(near(pts[0], [start.x, start.z]));
  for (const id of ["home", "pier"]) assert.ok(pts.some(p => near(p, PLACE[id].door)), `passes ${id}'s door`);
  assert.ok(pts.some(p => Math.abs(Math.hypot(p[0], p[1]) - PLAZA_RING) < 0.01), "and round the plaza");
  const last = along(pts, 1);
  assert.ok(near([last.x, last.z], [end.x, end.z]));
  assert.equal(last.y, 0.8, "she ends up on the deck, not in the lake");
  assert.ok(routeLength(pts) > 50);
  assert.deepEqual(route("home-step", "home-step"), []);
});

test("she never walks through the fountain, the bell tower or anyone's house", () => {
  const tower = toWorld(PLACE.plaza, BELL_TOWER);
  for (const from of SPOT_IDS) for (const to of SPOT_IDS) {
    const pts = route(from, to);
    if (!pts.length) continue;
    const a = spotPose(from), b = spotPose(to);
    for (let i = 0; i <= 300; i++) {
      const p = along(pts, i / 300);
      const atEnd = Math.hypot(p.x - a.x, p.z - a.z) < 0.7 || Math.hypot(p.x - b.x, p.z - b.z) < 0.7;
      if (!atEnd) assert.ok(Math.hypot(p.x - PLACE.plaza.x, p.z - PLACE.plaza.z) > 4.8, `${from} -> ${to} goes through the fountain`);
      assert.ok(Math.hypot(p.x - tower[0], p.z - tower[1]) > 1.3, `${from} -> ${to} goes through the bell tower`);
      for (const pl of PLACES) {
        if (pl.id === HUB || pl.id === SPOT[from].place || pl.id === SPOT[to].place) continue;
        assert.ok(Math.hypot(p.x - pl.x, p.z - pl.z) > 6.5, `${from} -> ${to} goes through ${pl.id}`);
      }
    }
  }
});

test("the ground: flat town, the observatory up its hill, the lake in a hollow", () => {
  assert.equal(groundHeight(0, 0), 0);
  assert.ok(Math.abs(groundHeight(HILL.x, HILL.z) - HILL.top) < 1e-9);
  assert.ok(groundHeight(LAKE.x, LAKE.z) < LAKE.water, "the lake bed is under the water");
  const up = route("plaza-fountain", "obs-telescope");
  const ys = [0, 0.5, 0.8, 1].map(f => along(up, f).y);
  assert.ok(ys[0] < 0.01 && ys[3] > 6.9, "she climbs the hill");
  assert.ok(ys.every((y, i) => i === 0 || y >= ys[i - 1] - 1e-9), "and never dips on the way up");
  // walking off the pier: along the deck, then down to the shore
  const off = route("pier-end", "pier-shore");
  assert.equal(along(off, 0.3).y, 0.8);
  assert.ok(Math.abs(along(off, 1).y - spotPose("pier-shore").y) < 1e-9);
});

test("every spot is real: in its place, facing somewhere, seats at sitting height", () => {
  for (const id of SPOT_IDS) {
    const s = SPOT[id], p = spotPose(id);
    assert.ok(PLACE[s.place].spots.some(x => x.id === id));
    assert.ok([p.x, p.z, p.y, p.h].every(Number.isFinite), id);
    if (s.seat !== undefined) assert.ok(s.seat >= 0 && s.seat <= 1, id);
    assert.ok(Math.hypot(p.x - PLACE[s.place].x, p.z - PLACE[s.place].z) < 12, `${id} is near ${s.place}`);
  }
  for (const p of PLACES) assert.ok(!SPOT[defaultSpot(p.id)].indoor);
});

test("a decision moves her, and she arrives when the walk ends", async () => {
  const m = awake(0);
  Mind.apply(m, { thought: "Off to the library.", say: "", activity: "walking", pose: "stand", go_to: "library", feeling: "keen", mood: 0.5, remember: "", opinions: [] }, 0);
  assert.equal(m.walk.to, "library");
  assert.equal(m.place, "home");
  const r = await Mind.step(m, { now: m.walk.end - 1, hour: 10, dtHours: 0 });
  assert.equal(r.skipped, "walking");
  Mind.settle(m, m.walk.end + 1);
  assert.equal(m.place, "library");
  assert.equal(m.walk, null);
});

test("she moves between spots in the same place, and does what she came for", () => {
  const m = awake(0);
  m.place = "cafe"; m.spot = "cafe-terrace";
  Mind.apply(m, { thought: "Menu first.", activity: "reading the menu", pose: "think", go_to: "stay", spot: "cafe-menu", prop: "none", mood: 0.3, opinions: [] }, 0);
  assert.equal(m.walk.to, "cafe");
  assert.equal(m.walk.toSpot, "cafe-menu");
  assert.ok(m.walk.end - m.walk.start < 5000, "a few steps, not a trip round town");
  assert.ok(!m.feed.some(f => f.kind === "move"), "no 'walking to' for a few steps");
  // a spot at another place is ignored when she's staying put
  const n = awake(0);
  Mind.apply(n, { thought: "hm", pose: "stand", go_to: "stay", spot: "pier-end", prop: "cup", mood: 0, opinions: [] }, 0);
  assert.equal(n.walk, null);
  assert.equal(n.prop, "cup");
  // the plan for when she gets there
  const o = awake(0);
  o.place = "plaza"; o.spot = "plaza-square";
  Mind.apply(o, { thought: "Books!", pose: "stand", go_to: "library", spot: "library-bench", prop: "none", mood: 0.4, opinions: [], then: { activity: "reading on the bench", pose: "read", prop: "book" } }, 0);
  Mind.settle(o, o.walk.end + 1);
  assert.equal(o.spot, "library-bench");
  assert.equal(o.pose, "read");
  assert.equal(o.prop, "book");
  assert.equal(o.activity, "reading on the bench");
});

test("she only sleeps in her bed", () => {
  const m = awake(0);
  m.place = "home"; m.spot = "home-bench";
  Mind.apply(m, { thought: "Bed.", pose: "sleep", go_to: "stay", spot: "home-bench", prop: "none", mood: 0, opinions: [] }, 0);
  assert.equal(m.spot, "home-bed");
  assert.equal(m.asleep, true);
  assert.equal(m.walk, null);
  const n = awake(0);
  n.place = "pier"; n.spot = "pier-end";
  Mind.apply(n, { thought: "So tired.", pose: "sleep", go_to: "stay", spot: "pier-end", prop: "none", mood: 0, opinions: [] }, 0);
  assert.equal(n.asleep, false, "no napping on the pier");
  assert.equal(n.pose, "sit");
});

test("old saves are brought up to date", () => {
  const old = { ...Mind.newMind(0), v: 1, place: "library", asleep: false, walk: { from: "home", to: "library", pts: [[0, 0]], start: 0, end: 1 } };
  delete old.spot; delete old.prop;
  const m = Mind.upgrade(old);
  assert.equal(m.v, 3);
  assert.equal(m.hoursHere, 0);
  assert.ok(Number.isFinite(m.lastSeen));
  assert.equal(m.spot, "library-steps");
  assert.equal(m.prop, "none");
  assert.equal(m.walk, null);
  m.spot = "pier-end";
  assert.equal(Mind.upgrade(m).spot, "library-steps", "a spot that isn't at her place is fixed");
  const p = Mind.position(m, 0);
  assert.ok(Number.isFinite(p.x) && p.walking === false);
});

test("bad decisions are cleaned up, not trusted", () => {
  const m = awake(0);
  Mind.apply(m, { thought: "<script>x</script>".repeat(30), pose: "fly", go_to: "the moon", mood: 99, opinions: [{ thing: "TEA", feel: 7 }, "nonsense"] }, 0);
  assert.ok(!m.thought.includes("<"));
  assert.ok(m.thought.length <= 200);
  assert.equal(m.pose, "stand");
  assert.equal(m.walk, null);
  assert.ok(m.mood <= 1);
  assert.equal(m.likes.tea, 0.6);
});

test("visitors' things wait at the place until she's there", async () => {
  const m = awake(0);
  assert.equal(Mind.visit(m, { place: "glasshouse", action: "seed", text: "a moonflower" }, 0).ok, true);
  assert.equal(Mind.visit(m, { place: "glasshouse", action: "seed" }, 0).ok, false, "needs words");
  assert.equal(Mind.visit(m, { place: "glasshouse", action: "dig" }, 0).ok, false);
  assert.equal(Mind.notice(m).length, 0, "she's at home, she can't see it");
  m.place = "glasshouse"; m.spot = "glass-plants";
  const seen = [];
  await Mind.step(m, { now: 1000, hour: 14, dtHours: 0 }, { think: async p => { seen.push(...p.events); return { thought: "A moonflower!", say: "", activity: "admiring the seed", pose: "tend", go_to: "stay", feeling: "delighted", mood: 0.8, remember: "", opinions: [{ thing: "moonflowers", feel: 0.9 }] }; } });
  assert.equal(seen.length, 1);
  assert.match(seen[0].text, /moonflower/);
  assert.equal(m.pending.length, 0);
  assert.ok(m.memories.some(x => x.text.includes("moonflower")));
  assert.ok(m.likes.moonflowers > 0.5);
});

test("gifts and the bell reach her anywhere; a knock wakes her", async () => {
  const m = Mind.newMind(0);
  m.energy = 0.5;
  assert.equal((await Mind.step(m, { now: 1, hour: 2, dtHours: 0 })).skipped, "asleep");
  Mind.visit(m, { place: "home", action: "knock" }, 2);
  const r = await Mind.step(m, { now: 3, hour: 2, dtHours: 0 });
  assert.equal(r.skipped, undefined);
  assert.equal(m.pending.length, 0);
  assert.equal(m.walk?.toSpot, "home-step", "she goes to see who's at the door");

  const n = awake(0);
  n.place = "pier"; n.spot = "pier-end";
  Mind.visit(n, { offering: "a red marble" }, 0);
  Mind.visit(n, { place: "plaza", action: "bell" }, 0);
  assert.equal(Mind.notice(n).length, 2);
});

test("what visitors leave stays a surprise until she finds it", async () => {
  const m = awake(0);
  const r = Mind.visit(m, { place: "home", action: "note", text: "you're brilliant" }, 0);
  assert.equal(r.ok, true);
  assert.ok(Number.isInteger(r.id));
  assert.ok(!JSON.stringify(Mind.publicView(m, 0)).includes("brilliant"), "nobody can read it before she does");
  m.place = "home"; m.spot = "home-step";
  await Mind.step(m, { now: 1000, hour: 10, dtHours: 0 });
  const v = Mind.publicView(m, 1000);
  assert.ok(v.feed.some(f => f.kind === "found" && f.text.includes("brilliant")));
  assert.ok(v.found.includes(r.id));
});

test("one journal entry a night, by the town's clock", async () => {
  const m = awake(0);
  Object.assign(m, { place: "home", spot: "home-step", energy: 0.1 });
  await Mind.step(m, { now: 0, hour: 23, day: 5, dtHours: 0 });
  assert.equal(m.asleep, true);
  assert.equal(m.journal.length, 1);
  // a knock at two in the morning gets her up; back to bed, no second entry
  Mind.visit(m, { place: "home", action: "knock" }, 10);
  await Mind.step(m, { now: 20, hour: 2, day: 6, dtHours: 0 });
  assert.equal(m.asleep, false);
  Mind.settle(m, 1e6);
  await Mind.step(m, { now: 1e6, hour: 2.5, day: 6, dtHours: 0 });
  assert.equal(m.asleep, true);
  assert.equal(m.journal.length, 1);
  // the next night, a new entry (in the demo a town night is minutes long)
  Object.assign(m, { asleep: false, energy: 0.1 });
  await Mind.step(m, { now: 2e6, hour: 22, day: 6, dtHours: 0 });
  assert.equal(m.journal.length, 2);
});

test("she settles into things: moving on depends on time, not on how often she thinks", () => {
  const trials = (dt, hoursHere) => {
    let moved = 0;
    for (let i = 0; i < 400; i++) {
      const m = awake(0);
      Object.assign(m, { place: "library", spot: "library-bench", activity: "reading under the lamp", hoursHere, hoursOnActivity: hoursHere });
      const d = Mind.offlineDecide(m, Mind.perceive(m, { hour: 13, dtHours: dt }));
      if (d.go_to !== "stay") moved++;
    }
    return moved / 400;
  };
  assert.ok(trials(1 / 40, 0.1) < 0.05, "on a 90-second tick she rarely gets up and goes");
  assert.ok(trials(1 / 3, 3) > 0.2, "after three hours somewhere she's likely to move on");
});

test("catching up: she lives through the hours nobody saw", async () => {
  const m = awake(0);
  Object.assign(m, { place: "cafe", spot: "cafe-table", energy: 0.5, lastSeen: 0 });
  const H = 60e3;                                        // the demo: a town hour is a real minute
  Mind.visit(m, { place: "library", action: "book", text: "The Lantern Atlas" }, 0);
  const hourAt = t => (18 + t / H) % 24, dayAt = t => Math.floor((18 + t / H) / 24);
  // from six in the evening to two the next afternoon: one night
  const line = await Mind.catchUp(m, { to: 20 * H, hourAt, dayAt, msPerTownHour: H });
  assert.match(line, /While nobody was watching \(about 20 hours\), Eris/);
  assert.match(line, /slept/);
  assert.equal(m.journal.length, 1, "one night, one entry");
  assert.equal(m.lastSeen, 20 * H);
  assert.equal(m.feed.at(-1).kind, "away");
  assert.ok(m.feed.filter(f => f.kind === "thought").length < 3, "the feed isn't flooded");
  assert.equal(await Mind.catchUp(m, { to: 20 * H + 1000, hourAt, dayAt, msPerTownHour: H }), null, "nothing to catch up on");
  // a very long gap: only the last few days are lived through
  const t0 = Date.now();
  const long = await Mind.catchUp(m, { to: 20 * H + 1000 * H, hourAt, dayAt, msPerTownHour: H, maxHours: 72 });
  assert.match(long, /about 42 days/);
  assert.ok(Date.now() - t0 < 2000);
  assert.ok(m.journal.length >= 3 && m.journal.length <= 5);
});

test("visitor text can't inject markup", () => {
  const m = awake(0);
  Mind.visit(m, { offering: "<img src=x onerror=alert(1)>\u0000" }, 0);
  assert.ok(!JSON.stringify(m.pending).includes("<"));
  assert.ok(!JSON.stringify(m.feed).includes("<"));
});

test("the offline brain gets her to bed and writes a journal", async () => {
  const m = awake(0);
  m.place = "arcade"; m.spot = "arcade-cabinet"; m.energy = 0.1;
  await Mind.step(m, { now: 0, hour: 23.5, dtHours: 0 });
  assert.equal(m.walk?.to, "home");
  assert.equal(m.walk?.toSpot, "home-bed");
  Mind.settle(m, m.walk.end + 1);
  const r = await Mind.step(m, { now: m.walk?.end ?? 1e6, hour: 23.9, dtHours: 0 });
  assert.equal(m.asleep, true);
  assert.equal(r.reflected, true);
  assert.equal(m.journal.length, 1);
  assert.equal(m.days, 1);
});

test("energy drains awake and comes back asleep", async () => {
  const m = awake(0);
  m.energy = 0.8;
  await Mind.step(m, { now: 0, hour: 10, dtHours: 5 }, { think: async () => ({ thought: "hm", say: "", activity: "sitting", pose: "sit", go_to: "stay", feeling: "ok", mood: 0, remember: "", opinions: [] }) });
  assert.ok(m.energy < 0.55);
  m.asleep = true; m.place = "home"; m.spot = "home-bed"; m.walk = null;
  await Mind.step(m, { now: 1, hour: 3, dtHours: 4 });
  assert.ok(m.energy > 1.05 - 0.45);
});

test("a stable taste: the same thing feels the same to the same Eris", () => {
  const m = awake(0);
  assert.equal(Mind.taste(m, "Jazz"), Mind.taste(m, "jazz"));
  const values = ["tea", "rain", "jazz", "spiders", "maps"].map(t => Mind.taste(m, t));
  assert.ok(values.every(v => v >= -1 && v <= 1));
  assert.ok(new Set(values).size > 1);
});

test("the decision schema lists every place", () => {
  assert.deepEqual(Mind.DECISION_SCHEMA.properties.go_to.enum.slice(1), PLACES.map(p => p.id));
  assert.match(Mind.promptFor(Mind.perceive(awake(0), { hour: 9.5 })), /09:30, morning/);
});

test("the town changes every day, the same way for everyone", () => {
  const day = 20796;
  assert.deepEqual(Days.discoveries(day), Days.discoveries(day), "same day, same things");
  const books = new Set(Array.from({ length: 20 }, (_, i) => Days.discoveries(day + i).find(d => d.place === "library").text));
  assert.ok(books.size > 15, "a new book most days");
  for (const d of Days.discoveries(day)) {
    assert.ok(d.place === "sky" || PLACE[d.place], d.place);
    assert.ok(d.thing && d.text && d.key.includes(":"));
  }
  const kinds = new Set();
  for (let h = 0; h < 24 * 120; h += 3) {
    const w = Days.weatherAt(day + Math.floor(h / 24), h % 24);
    kinds.add(w.kind);
    assert.ok(["clear", "cloudy", "rain", "snow", "fog", "wind"].includes(w.kind));
    assert.ok(Number.isFinite(w.temp) && w.temp > -15 && w.temp < 35);
  }
  assert.ok(kinds.size >= 5, `the weather varies: ${[...kinds]}`);
  assert.deepEqual(Days.weatherAt(day, 13.5), Days.weatherAt(day, 13.5));
  // the moon: a known full moon (25 January 2024) and new moon (9 February 2024)
  assert.match(Days.moonName(Days.moonPhase(19747, 18)), /full/);
  assert.match(Days.moonName(Days.moonPhase(19762, 23)), /new/);
  assert.equal(Days.dateText(20796), "Wednesday 9 December");
});

test("she goes and sees what's new, and makes up her mind about it", async () => {
  const day = 20796;
  const book = Days.discoveries(day).find(d => d.place === "library");
  const m = awake(0);
  Object.assign(m, { place: "library", spot: "library-steps", hoursHere: 0.2 });
  const p = Mind.perceive(m, { hour: 11, day, dtHours: 0.05 });
  assert.deepEqual(p.news.map(n => n.key), [book.key]);
  assert.ok(!p.elsewhere.includes("The Quiet Stacks"));
  assert.match(Mind.promptFor(p), /New here today:\n- a new book on the returns shelf/);
  assert.match(Mind.promptFor(p), /Weather: .*°C/);
  await Mind.step(m, { now: 1000, hour: 11, day, dtHours: 0.05 });
  assert.equal(m.seen[book.key], day, "seen now");
  assert.ok(Object.keys(m.likes).includes(book.thing.toLowerCase()), "and she has an opinion");
  assert.match(m.activity, /^reading "/);
  assert.equal(Mind.perceive(m, { hour: 11.2, day, dtHours: 0.05 }).news.length, 0, "she doesn't see it new twice");
  // carrying on with it a while: the same activity, a fitting thought
  let kept = 0;
  for (let i = 0; i < 50; i++) {
    const d = Mind.offlineDecide(m, Mind.perceive(m, { hour: 11.2, day, dtHours: 1 / 40 }));
    if (d.activity === m.activity) kept++;
  }
  assert.ok(kept > 35, `she stays with the new book a while (${kept}/50)`);
});

test("weather she can feel, and activities that only happen in it", () => {
  const m = awake(0);
  Object.assign(m, { place: "plaza", spot: "plaza-bench", weatherSeen: "clear" });
  // find a snowy hour
  let day = 20796, hour = 0;
  outer: for (let d = day; d < day + 400; d++) for (let h = 0; h < 24; h++) if (Days.weatherAt(d, h).kind === "snow") { day = d; hour = h; break outer; }
  assert.equal(Days.weatherAt(day, hour).kind, "snow");
  m.seen = Object.fromEntries(Days.discoveries(day).map(d => [d.key, day]));
  const p = Mind.perceive(m, { hour, day, dtHours: 0.05 });
  let reacted = 0;
  for (let i = 0; i < 20; i++) if (Mind.offlineDecide(m, p).opinions.some(o => o.thing === "snow")) reacted++;
  assert.ok(reacted > 10, "she notices the snow");
  m.weatherSeen = "snow";
  const acts = new Set();
  for (let i = 0; i < 300; i++) acts.add(Mind.offlineDecide(m, { ...p, hoursHere: 0, activity: "x" }).activity);
  assert.ok([...acts].some(a => /snow/.test(a)), `snow games: ${[...acts]}`);
  const dry = Mind.perceive(m, { hour: 12, day: 20796, dtHours: 0.05 });
  for (let i = 0; i < 300; i++) assert.ok(!/snow/.test(Mind.offlineDecide(m, { ...dry, weather: { ...dry.weather, kind: "clear" }, hoursHere: 0, activity: "x" }).activity));
});

test("the server saves her, answers visits and rate-limits them", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eris-"));
  const file = path.join(dir, "eris.json");
  let t = 1_000_000;
  const world = createWorld({ file, clock: () => t, hourOf: () => 12, logger: quiet });
  const server = createHttp(world, { clock: () => t });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const state = await (await fetch(`${base}/api/state`)).json();
    assert.equal(state.live, true);
    assert.equal(state.place, "home");

    const post = body => fetch(`${base}/api/visit`, { method: "POST", body: JSON.stringify(body) });
    assert.equal((await post({ place: "cafe", action: "song", text: "Moonlight Shuffle" })).status, 200);
    assert.equal((await post({ offering: "a paper star" })).status, 429);
    t += 20000;
    assert.equal((await post({ place: "nowhere", action: "x" })).status, 400);
    assert.equal((await post({ offering: "x".repeat(5000) })).status, 413);

    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.equal(saved.pending.length, 1);
    assert.equal((await fetch(`${base}/../server.js`)).status, 404);
    assert.equal((await fetch(`${base}/`)).status, 200);

    await world.tick();
    const again = createWorld({ file, clock: () => t, logger: quiet });
    assert.equal(again.mind.born, saved.born, "she's loaded back, not reborn");
  } finally {
    world.stop();
    server.close();
  }
});

test("after the server's been off, she's lived through the gap", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eris-"));
  const file = path.join(dir, "eris.json");
  const m = Mind.newMind(0);
  Object.assign(m, { asleep: false, place: "library", spot: "library-bench", energy: 0.6, lastSeen: 0 });
  fs.writeFileSync(file, JSON.stringify(m));
  let t = 14 * H;                                        // switched off at six in the evening, back at eight
  const world = createWorld({ file, clock: () => t, hourOf: x => (18 + x / H) % 24, dayOf: x => Math.floor((18 + x / H) / 24), logger: quiet });
  await world.tick();
  world.stop();
  assert.ok(world.mind.feed.some(f => f.kind === "away" && /about 14 hours/.test(f.text)));
  assert.equal(world.mind.journal.length, 1);
  assert.equal(world.mind.lastSeen, t);
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).lastSeen, t, "and that's saved");
});

test("when Claude fails she thinks offline, and rests the brain", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eris-"));
  let calls = 0, t = 0;
  const brain = { think: async () => { calls++; throw new Error("no key"); }, reflect: async () => { throw new Error("no key"); } };
  const world = createWorld({ file: path.join(dir, "e.json"), brain, clock: () => t, hourOf: () => 12, logger: quiet });
  Object.assign(world.mind, { asleep: false, energy: 0.9 });
  await world.tick(); t += 60e3;
  await world.tick();
  world.stop();
  assert.equal(calls, 1, "only tried Claude once in ten minutes");
  assert.ok(world.mind.feed.length >= 2);
});

test("the Claude brain asks for her decision as JSON, with a cached system prompt", async () => {
  const { makeBrain, MODEL } = await import("../brain.js");
  const sent = [];
  const reply = { stop_reason: "end_turn", usage: {}, content: [{ type: "text", text: JSON.stringify({ thought: "Hi", say: "", activity: "sitting", pose: "sit", go_to: "stay", feeling: "calm", mood: 0.1, remember: "", opinions: [] }) }] };
  const create = async params => { sent.push(params); return reply; };
  const brain = makeBrain({ client: { beta: { messages: { create } }, messages: { create } }, log: quiet });
  const d = await brain.think(Mind.perceive(awake(0), { hour: 9 }));
  assert.equal(d.thought, "Hi");
  const p = sent[0];
  assert.equal(p.model, MODEL);
  assert.equal(p.system[0].cache_control.type, "ephemeral");
  assert.equal(p.output_config.format.type, "json_schema");
  assert.equal(p.output_config.effort, "low");
  reply.stop_reason = "refusal";
  await assert.rejects(brain.think(Mind.perceive(awake(0), { hour: 9 })));
});
