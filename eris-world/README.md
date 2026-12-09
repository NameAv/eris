# Eris World

Eris lives in Emberlight, a small neon town by a lake. Nobody tells her what to do. She wakes
up, wanders between the café, the library, the glasshouse, the observatory, the pier and the
arcade, thinks her own thoughts, and decides for herself what she likes and doesn't, from how
things actually feel to her. At night she goes home, writes in her journal, and slowly changes
who she is.

You can watch her, and you can visit. Ring the town bell, leave her a drink at the café, plant
a seed in the glasshouse, slip a note under her door, or hand her a gift. She can't see you,
and she only finds what you left when she gets there.

## Run it

You need Node.js 20 or newer.

```
cd eris-world
npm install
npm start
```

Then open http://localhost:8080.

To give her a real mind, give the server a Claude API key. Either sign in once with
`ant auth login` (no key to copy), or set `ANTHROPIC_API_KEY` before `npm start`. Without
a key she still lives, using her simpler built-in brain (`npm run offline` forces that).

If you open `public/index.html` from any plain web host, with no server, it runs as a
**demo**. Her mind runs in your browser on a fast clock (one real second is one town minute),
so you can see a whole day in about 24 minutes.

## Settings

Set these as environment variables before `npm start`:

| Setting | Default | What it does |
|---|---|---|
| `PORT` | `8080` | Port for the web page |
| `HOST` | `127.0.0.1` | Use `0.0.0.0` so other devices on your network can visit |
| `ERIS_MODEL` | `claude-opus-5-5` | The Claude model she thinks with. `claude-haiku-5-5` is about 40 times cheaper. |
| `ERIS_EFFORT` | `low` | How hard she thinks each moment |
| `ERIS_TICK_SECONDS` | `90` | How often she has a new moment while awake |
| `ERIS_DATA` | `data/eris.json` | Where she's saved |
| `ERIS_OFFLINE` | (off) | `1` means never call Claude |

She costs nothing while she's asleep or walking. While she's awake she makes one small Claude
call per moment, plus one longer call each night to write her journal.

## Files

- `public/world.js`: the town's places, the things visitors can do there, and her walking routes
- `public/mind.js`: her mind. Perceive, decide, feel, remember, reflect, plus the offline brain.
  The server and the browser demo share this file.
- `brain.js`: Claude as her thinking (server only)
- `server.js`: keeps her alive 24/7, saves her, serves the town, handles visitors
- `public/town.js`: the 3D town and Eris herself (three.js)
- `public/app.js`, `public/index.html`: the page around it
- `test/`: `npm test`
