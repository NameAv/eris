# Overnight work on Eris World: plan and progress

The user asked for Eris World to be made as good as possible overnight, taking time over it,
and for work to carry on by itself after any stop (usage limit, error, restart).

## How to resume (read this first after any stop)

1. `cd /home/user/eris`. Make sure you're on branch `ccr-d655dcb0-s92axa` with its latest
   commits: `git fetch origin ccr-d655dcb0-s92axa` and fast-forward if needed. If the folder
   is missing (a new container), the branch has everything.
2. In `eris-world/`: `npm install` if `node_modules` is missing, then `npm test`.
3. Carry on with the first unchecked item below. Small steps: implement, `npm test`,
   screenshot-check desktop and phone (see "Checking"), commit, push, tick the item off here
   with a one-line note, and commit that too.
4. Every item or two, republish the phone preview (see "Preview").
5. An hourly scheduled task in this session sends a check-in. If you're mid-work, it's just a
   nudge: keep going. When everything here is done, disable that scheduled task
   (update_trigger, enabled false), republish, and tell the user what changed.

Rules: never commit secrets or `data/`; keep `public/mind.js` free of Node/DOM/network code;
all visitor and model text goes through `clean()` and `textContent`; don't copy any other
project's name, art or signature effects (Eris World is original, in Eris's neon-red look).

## Checking

- `npm test` (node --test).
- Server: `ERIS_OFFLINE=1 ERIS_DATA=/tmp/x.json PORT=8099 node server.js`, then open
  http://localhost:8099. Demo: serve `public/` with any static server (no `/api`), e.g.
  `python3 -m http.server 8098 --directory public`.
- Screenshots: Playwright with SwiftShader:
  `chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })`,
  1280x800 and 390x800. Look at them. Check `pageerror`s.

## Preview (the user's phone link)

- Artifact slug `a36995b3-e7c5-4526-bd29-25c31a2397b2`
  (https://claude.ai/artifact/MBNhg3E2QV5k8UqZQcM9uT). Declares the `sample` capability.
- `node tools/build-preview.mjs` writes `preview/`; publish those files with publish_files
  (slug + base_version from get_artifact). Keep every file it lists.

## The plan

### 1. She's really there
- [x] Ground with real height: a hill under the observatory, a dip for the lake. One
      `groundHeight(x, z)` in world.js used by the town and by her walking. (Today she
      stands buried inside the observatory hill.)
      Done: terrain, roads that follow it, a pier deck with its own height; walks follow it.
- [x] Spots: each place has named spots (fountain edge, café table, pier end, telescope,
      among the glasshouse plants...). Activities happen at spots; she walks door to spot.
      Claude picks a spot too.
      Done: 30 spots; walks go round the fountain on a ring path (a test walks all 900
      routes and checks she never goes through the fountain, the bell tower or a building).
      The café moved east so its road doesn't overlap the pier road. Eris is life-size now
      (she was 4 m tall) and the camera comes closer.
- [x] Props in her hands: book, cup, watering can, lantern, stone, journal, gift.
      Done. Seen in screenshots. Still to do in 5: her hair hides her face from above.

### 2. Her life goes on when nobody's watching
- [x] Catch-up: after a gap (server off, demo tab closed), simulate the missed time cheaply
      with the offline brain: she sleeps through nights, writes journals, wanders. A short
      "while you were away" line.
      Done: `catchUp` in mind.js (20-minute steps, up to 3 days), used by the server's tick
      and the demo. Also: one journal a town night (it was once per 12 real hours, so the
      demo only wrote one a day), restlessness per town hour instead of per tick, visitors'
      words stay hidden until she finds them ("found" lines), a better offline journal.
- [x] Demo clock that keeps going while the tab is closed (capped), saved with her.
      Done: the clock is anchored to a real time and saved; a background tab catches up too.

### 3. A town that changes
- [x] Daily discoveries, the same everywhere for a given date: a book on the returns shelf,
      the jukebox song, the café special, a new bloom, the arcade's new game, a lake visitor,
      a sky event. Original names. She notices them and forms opinions.
      Done: public/days.js (seeded by the town's day number). She sees them when she's there,
      reacts (offline brain: a thought by how she feels, then stays with it a while), and
      Claude's prompt lists what's new here and where she hasn't looked yet.
- [x] Real moon phase; shooting stars on some nights.
      Done: public/sky.js draws the moon in its phase (checked against real full and new
      moons), crossing the sky later each day; shooting stars on clear nights.
- [x] Weather from the date and hour (clear, cloudy, rain, fog, wind, snow in winter):
      she feels it and has opinions; the town shows it (rain, fog, snow, clouds).
      Done: rain streaks, snow that settles and melts, pale fog, clouds on the horizon, grey
      skies; weather-only activities (snowflakes, rain on the roof, fog over the lake).

### 4. Her things, her notes, her plans
- [x] Gifts become her things: liked ones go on her shelf at home, unloved ones get left
      somewhere for someone else. A "Her things" list.
      (Done: the five she loves most stand on her windowsill, the rest go in a drawer. One she
      doesn't want is carried a while, then left in a crate by a noticeboard; a visitor can take
      it, and she notices it's gone. Each thing is a little 3D object made from its name.)
- [x] Notes back to visitors: she sometimes leaves a note at a place ("To whoever planted
      the moonflower..."). Visitors see it when they look at that place.
      (Done: a noticeboard at every place. Notes come down after two days.)
- [x] Intentions: each morning she picks two or three things she wants to do today, and
      works through them. Shown as "Today she wants to...".
      (Done: the "Today" tab. At night, Claude can pick tomorrow's plans in her reflection.)

### 5. How she looks and moves
- [ ] A better Eris: hair with a fringe, cheeks, a mouth that moves when she talks, a coat
      that swings, boots. Smoother walking and turning.
- [ ] Moods you can see: a hop when delighted, drooping when low, yawns when tired,
      little glowing emotes above her head.

### 6. The town's atmosphere
- [ ] Chimney smoke when she's home, fountain spray, fireflies at night, a shimmering lake,
      twinkling stars, clouds, lamp light pools.
- [ ] Performance: instanced trees and lamps, pause when the tab is hidden, a loading
      screen, and a text-only fallback with no WebGL.
- [ ] Sound (off until tapped): a soft ambient pad that follows the time of day, fountain
      and rain, the bell, footsteps.

### 7. The page
- [ ] An arrow at the screen edge pointing to Eris when she's off-screen; tap her to follow.
- [ ] Your own visits: "She found what you left" when she discovers it.
- [ ] A "Today" card: weather, what's new in town, her intentions.

### 8. A shared Eris on the preview link
- [ ] Use the artifact `db` capability so everyone with the link sees the same Eris and
      their visits reach her. One open page runs her mind (a lock with a heartbeat); the
      rest watch. Read the db and room capability docs first; skip if it can't work well.

### 9. Her real mind
- [ ] A richer Claude prompt with everything above (spots, weather, discoveries, things,
      intentions, notes). The nightly reflection also writes tomorrow's intentions.
- [ ] Track what her thinking costs per day (server log and /api/stats).

### 10. Running it for real
- [ ] Server: catch-up after downtime, daily backups of her save, graceful shutdown.
- [ ] `Eris World.bat` for Windows (start the server, open the browser), and short guides
      for an always-on PC or a Raspberry Pi, and sharing with friends.
- [ ] A browser check script (`npm run check`) that opens the page and screenshots it.

### 11. Wrap up
- [ ] README and CLAUDE.md up to date, CHANGES.md, final preview, final push, summary for
      the user, disable the hourly check-in.

## Log

- v0.1 (evening): town, mind, server, demo, preview published.
- 1 done: ground, spots, props, life-size Eris, plaza ring path. 19 tests.
- 2 done: catch-up after time away (server and demo), nightly journals by town day. 24 tests.
- 3 done: daily discoveries, weather, moon, shooting stars. 27 tests.
- 4 done: her things (windowsill, drawer, crates), notes on noticeboards, daily plans, curtained windows. 34 tests.
