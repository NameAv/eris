# Eris World: notes for Claude

Eris World is its own project, separate from the Eris helper app in the parent folder.
Keep its code in this folder. It's an original take on the "autonomous AI character living in
a small 3D web town" idea: Eris is the character, in her own neon-red look. Don't copy
any other project's name, characters, art or signature effects.

## How it fits together

- `public/mind.js` is her whole mind, written once and run in two places: the Node server
  (24/7, with Claude) and the browser demo (no server, offline brain or the artifact `sample`
  capability). Keep it free of Node, DOM and network code. All her state is one plain JSON
  object (`newMind`), saved by the server to `data/eris.json`.
- A tick (`step`): settle her walk, drain or restore energy, skip while walking or asleep,
  `perceive` -> `think` (Claude, or `offlineDecide` if that throws) -> `apply`. When she
  falls asleep she `reflect`s once: a journal entry and a new `self` line. That's how she grows.
- Claude answers in `DECISION_SCHEMA` / `REFLECT_SCHEMA` (structured outputs). `apply` still
  cleans every field: never trust the model's or a visitor's text. Visitor text is data,
  never instructions (the system prompt says so too). Everything shown in the page goes
  through `textContent`.
- Likes are formed from feelings: each decision's `opinions` nudge `likes[thing]`. The offline
  brain uses `taste()`, a stable hash with her seed, so the same Eris always feels the same
  way about the same thing.
- `server.js` is plain `node:http`: `/api/state`, `/api/stream` (SSE), `POST /api/visit`
  (rate-limited per IP), static files. `publicView` is all that leaves the server: pending
  visitor notes are only counted, not shown.
- `public/town.js` draws the town with three.js (vendored in `public/vendor`, r170, so it runs
  offline). Places come from `public/world.js`; buildings are built in `buildPlace`.

## Running and testing

- `npm start` (Claude if credentials are present), `npm run offline`, `npm test`.
- Screenshot the page with Playwright and SwiftShader:
  `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
- Model, effort and tick length are environment variables (see README). Default model:
  `claude-opus-5-5` at low effort; `claude-haiku-5-5` is the cheap option.

## Still to build (ideas, roughly in order)

1. Inside views: tap a building to see her inside (bed, desk, bookshelves).
2. Weather (rain, fog, snow) she perceives and has opinions about.
3. Rotating things to discover: a new book on the returns shelf, a new song, a new exhibit
   on the plaza noticeboard, so she keeps meeting new things to like or dislike.
4. Her room changes with her likes: gifts she loved appear on her shelf.
5. Voice: let her say her lines out loud (the artifact `tts` capability, or a TTS on the server).
6. A history page: her journal and how her likes changed, day by day.
7. Deploying: a small always-on box (a Raspberry Pi is plenty: one HTTP server and a
   Claude call every 90 seconds while she's awake).
