import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as Mind from "../public/mind.js";
import { PLACES, PLACE, route, along, routeLength } from "../public/world.js";
import { createWorld, createHttp } from "../server.js";

const H = 3600e3;
const quiet = { info() {}, warn() {}, error() {} };

function awake(now = 0) {
  const m = Mind.newMind(now);
  Object.assign(m, { asleep: false, pose: "stand", energy: 0.9 });
  return m;
}

test("routes go through the plaza and end at the door", () => {
  const pts = route("home", "pier");
  assert.deepEqual(pts[0], PLACE.home.door);
  assert.deepEqual(pts[1], PLACE.plaza.door);
  assert.deepEqual(pts.at(-1), PLACE.pier.door);
  const end = along(pts, 1);
  assert.deepEqual(end.slice(0, 2), PLACE.pier.door);
  assert.ok(routeLength(pts) > 50);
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
  m.place = "glasshouse";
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

  const n = awake(0);
  n.place = "pier";
  Mind.visit(n, { offering: "a red marble" }, 0);
  Mind.visit(n, { place: "plaza", action: "bell" }, 0);
  assert.equal(Mind.notice(n).length, 2);
});

test("visitor text can't inject markup", () => {
  const m = awake(0);
  Mind.visit(m, { offering: "<img src=x onerror=alert(1)>\u0000" }, 0);
  assert.ok(!JSON.stringify(m.pending).includes("<"));
  assert.ok(!JSON.stringify(m.feed).includes("<"));
});

test("the offline brain gets her to bed and writes a journal", async () => {
  const m = awake(0);
  m.place = "arcade"; m.energy = 0.1;
  await Mind.step(m, { now: 0, hour: 23.5, dtHours: 0 });
  assert.equal(m.walk?.to, "home");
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
  m.asleep = true; m.place = "home";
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
