# Eris

A voice helper that sits on your screen. Hold **F8**, ask "how do I add a Rigidbody?",
and Eris draws a red box around what to click and talks you through it one step at a time.

## Setup (Windows, once)

1. Install Python 3.11+ from python.org and tick **"Add python.exe to PATH"**.
2. Unzip this folder somewhere it can stay (e.g. Documents\Eris).
3. Double-click **install.bat**. It installs everything (fingerprint-checked) and puts an **Eris**
   icon on your Desktop. Windows may warn about it: click *More info*, then *Run anyway*.
4. Eris opens and asks for your API key (get one at console.anthropic.com). Paste it in and click Save.

After that, just open **Eris** from the Desktop. No command window.

## Using it

- **Click the big button to start a call.** Then just talk: she works out when you start and
  stop speaking, and keeps listening until you click again to hang up. She doesn't listen while
  she's talking, so she never hears herself.
- **Hold F8** (or hold the button) for push-to-talk. Or type in the box.
- Click inside the red box and Eris moves to the next step on her own.
- **She watches while she helps.** When your screen changes (you typed, a page loaded, you
  clicked something else) she takes a fresh look and carries on, or helps you get back on track.
  Turn it off in Settings, then Guiding.
- **Precise boxes:** she draws the box, then snaps it onto the real edges of the thing to click,
  using Windows' own element info (browsers, most apps) or the pixels on screen (Unity), and
  double-checks with a zoomed-in look.
- **Her own personality and memory:** ask her to pick a profile picture and it becomes her
  avatar in the app. She remembers things between sessions (Settings, then Forget everything).
- **The box follows its button.** Scroll or move the window and the box slides along with
  the thing she pointed at, in a split second and without asking the AI again. If the button
  disappears, she takes a fresh look. (Settings, then Guiding, then *Box follows what it points at*.)
- **Wrong box?** Click *Wrong box* and she looks again, knowing the last one was wrong.
- **Drags, shortcuts and scrolling.** To drag something (a script onto an object in Unity), she
  boxes it and draws a glowing arrow to a dashed *drop here* box. Shortcuts show as a big badge
  (*press Ctrl + S*). When what you need is further down, an arrow at the edge of the window shows
  which way to scroll.
- She looks at the screen your app is on, even when your mouse is over Eris on another screen.
- **She learns your tasks.** When a task goes well, she keeps its steps as a recipe. Ask for
  something similar in the same app later and she follows the steps that worked, still checking
  the screen at every step (and keeps it brief once you've done it a few times).
- **She learns from her mistakes.** When you press *Wrong box* and her next box is right, she
  notes the mix-up and avoids it next time. Where you've finished lots of tasks, she skips the
  basics. Settings, then Eris, shows what she's learned (and can forget it).
- **She shows the plan.** For longer tasks she lists the steps ahead in the chat, and the line
  under the chat says which step you're on.
- **She hears you while you talk.** Your words are turned into text at every pause as you
  speak, so when you let go only your last few words are left: she starts looking sooner.
- **Observation.** Ask for one thing on screen by its name ("click Images") and its box shows
  straight away; her normal look then checks it.
- **She looks at your window.** She picks the window under your mouse when you ask (or the
  one you were last in) and sends just that window, not your whole screen: quicker, and she
  won't mix it up with something on your other monitor.
- **Future sight.** While you do a step (a click, or typing and pressing Enter) she works out
  the next one, so
  the moment you click, its box and words come straight away (when what it names is on the new
  screen), and its words are already turned into speech so her voice starts at once. Tasks
  you've done before work the same way from their first step. Her normal look still checks
  it and replaces it if it's wrong. Costs one extra
  quick AI request per click step; Settings, then Guiding, then *Future sight*.
- **She checks each step.** Right after you click her box she takes a quick free look: if
  nothing changed she puts the box back and asks for another click, and otherwise she knows
  whether a new window opened or the page changed before she looks again.
- **She knows her way around** Unity, Blender, VS Code, browsers, File Explorer and Windows
  Settings (menu paths, panels and shortcuts), so even the Free brain gets those right.
- When you need to type something, she shows exactly what to type inside the box.
- **Next step / F9** is for steps that aren't a click (typing, dragging).
- **Stop / F10** clears everything. **New task** makes her forget the last task.
- **Choose the window she looks at:** click the crosshair at the top, then click any window.
  She looks only at that one (even on another monitor, even when you switch apps) until you
  click the crosshair again. Without it she uses the window under your mouse when you ask.
- **Guides:** Settings, then Guides lists the tasks she's guided you through, with their steps.
  Click Run to do one again (every step shows straight away) or Remove to forget it.
- **Settings:** the gear at the top.
- **Pause her:** click her status (Ready) at the top and she ignores the hotkeys until you click
  it again.
- **Volume:** click the speaker at the top for her volume slider and *Talk out loud* (off: she
  stays quiet and only shows her replies in the chat). Also in Settings, then Voice.
- The step buttons (Next step, Wrong box, Stop, New task) appear once you've asked something.
- **Settings**: brain, voice, hotkeys, box timeout, keep-on-top, and a *Test the red box* button.
- **Her look:** a neon-red HUD. Black, sharp red lines and streaks of red light drifting across
  the top, with a glitch now and then (Settings, then Eris: *Glitch effects*). The box on your
  screen takes a HUD shape that suits what it points at (a ring for small icons, a slim bar for
  search bars and fields, a frame with a tab for buttons, corner brackets for big things), and
  each new box is a slightly different version. Every label (what to type, *drag*, *drop here*,
  shortcuts, scrolling) is the same solid red plate, and drags get a HUD line to an arrowhead.
  If the box ever misbehaves, Settings, then Guiding, has a plain *Simple* box.

## Eris Unity (teacher mode)

Eris Unity teaches you to make your own open-world story game in Unity, one step at a time.
You do every step yourself: she shows you the code to type, and your story, quests, levels
and art stay yours.

- **Start it:** double-click **Eris Unity.bat** in the Eris folder, or in Settings, then Eris,
  set *Mode* to *Unity teacher* (*Guide* switches back). She remembers the mode.
- **Lessons:** 20 lessons, from finding your way around the editor to building for Steam:
  terrain, walking with your first script, a third-person camera, day and night, dialogue,
  quests, inventory, NPCs that walk around, animation, sound, saving, menus and performance.
  The bar at the top shows your lesson. Click **Start** and she teaches it from whatever is on
  your screen, then click **Done** when you've finished it.
- **She shows you the code, you type it.** In the editor she boxes where things are, as usual.
  For code she shows exactly what to write, with comments explaining each part, in a code
  window beside her (numbered and coloured like an editor; a link in the chat opens it again;
  click a line number to copy that line, select and Ctrl+C, or Copy all),
  and boxes where it goes in your file. She never reads code out loud. Red Console errors get
  explained in plain words, with the fixed lines to type. After a step she often adds a short
  *why* (shown in the chat, read out after the instruction).
- **Her Unity handbook.** In Eris Unity she has checked facts about Unity 6: the editor
  in detail (toolbars, Scene view overlays, Inspector menus, the Console), the best way to do
  common jobs (and why), C# the efficient Unity way (and what each common error code means),
  Visual Studio / VS Code setup and shortcuts, its shortcuts, C# basics, what changed in Unity 6 (old tutorials still show the old
  names), what the common Console errors mean, and a page for each lesson. Each lesson
  brings its own page, and questions bring the pages they mention (ask about prefabs and
  she gets the prefab page). She reads your Unity version from its title bar and teaches
  that version, with links to its own manual. On the Opus brain, when something isn't in the
  handbook, she searches Unity's official docs (only docs.unity3d.com, docs.unity.com and
  learn.unity.com) for your version before answering. When she isn't sure, she tells you where to look it up rather
  than guess.
- **She reads your project** (on your PC only, and she never changes a file): its scripts
  and scenes, the script open in Visual Studio Code or Rider (she finds it from the window
  title; Visual Studio doesn't show the file name there, so she reads that one from the
  screen), and the newest errors in Unity's log. So she can point at the exact line and
  explain what's wrong with it, with the fixed lines to type.
- **She remembers your game.** When you finish something that lasts (a script, a scene, a
  prefab), she notes it, so later lessons build on what you actually made.
- **Your notebook.** Every "why" she tells you is kept under its lesson. Click the lesson bar
  to read them. Just notes: nothing to answer.
- **Cheaper long sessions.** While you work on a step, a quick look from the cheap Haiku brain
  checks whether you're done; the full Opus brain only comes in when there's something new to
  teach.
- **She plans before she points.** At the start of each Unity task (and when you press Stuck)
  she thinks it through harder to pick the best way for your version and project; the steps
  after that stay quick.
- **Stuck?** Each press of **Stuck** gives a bigger hint: a nudge, then the exact menu or
  function, then she points at it and explains it fully.
- **Steam:** Valve's AI disclosure covers AI-made content that ships in your game, not tools
  that helped you learn or code. As everything in the game is made by you, the disclosure
  questions are a no. (Check Steamworks' current wording when you get there.)

## Privacy

- While you type into a password, email, card or code box, Eris takes **no screenshots**.
- Those boxes are **blacked out** in every screenshot before it leaves your PC.
- Password managers (and any app you add in Settings, then Privacy) are never looked at.
- The keyboard hook only keeps her hotkeys and Enter. Everything you type is dropped instantly.
- The Free brain keeps everything on your PC.
- Her red box is hidden from screenshots and screen recordings, so she never mistakes her own
  box for part of the page. Want it in a recording or screen share? Settings, then Guiding.
- *Wrong box* keeps that screenshot (private boxes already blacked out) in the `mistakes`
  folder next to the log, on your PC only, so her real mistakes can become tests. The newest
  30 are kept. Delete the folder any time.
- What she learns (recipes in `recipes.json`, lessons and how many tasks you've finished in each
  app in `experience.json`) is kept next to the log, on your PC only. Settings, then Eris, shows it
  and can forget it; *Forget everything* clears it too.

Detection uses Windows' accessibility info (the same info screen readers use). Apps that draw their
own password boxes can't be detected, so use the blocklist or the Active switch for those.

## Safety

**What Eris connects to (and nothing else):**

| Where | Why |
|-------|-----|
| api.anthropic.com | the Claude brains (screenshots and your question) |
| localhost:11434 | the Free brain (Ollama, on your own PC) |
| speech.platform.bing.com | the Natural voice (only the sentences she says) |
| huggingface.co | one-time download of the speech-recognition model |
| github.com | checking for and downloading updates |

**How it's protected:**
- **Locked installs.** Every library is pinned to an exact version, and pip checks each
  download's fingerprint (hash), so a tampered package is refused.
- **Safe updates.** She checks once each time she opens; when a new version is ready, a card
  under her header says what's new, with Update now and Later. Updates only install when you
  click Update now. They come only from this repo, over HTTPS, and must be newer than what you
  have. They can only replace Eris's own files, inside her folder, and new libraries come from
  the fingerprint-checked lock. Settings, then App, then Check now checks by hand.
- **Your API key** is encrypted with Windows' own protection (DPAPI), tied to your Windows login.
  It's never stored in this repo or sent anywhere except Anthropic.
- **Privacy** (above): she looks away from passwords, blacks out private fields, and never hears
  what you type.
- **Scam-aware.** Text on screen is treated as content, never as instructions. She won't steer you
  to enter passwords on sites you didn't choose, download things, or disable security, and she
  warns you about obvious scams.

**If you run this repo:** turn on two-factor authentication on your GitHub account. Everyone's
updates come from here, so protect it.

## Brains (Settings, then Brain)

| Option | Cost | Notes |
|--------|------|-------|
| **Best** (Claude Opus) | about 2 cents a step | Smartest, most accurate boxes. Needs an API key. |
| **Cheap** (Claude Haiku) | about 40x less | $5 lasts thousands of steps. Needs an API key. |
| **Free** (local, Ollama) | free | Runs on your PC. Install [Ollama](https://ollama.com/download), pick a model in Settings, then Brain, and paste its download command into Command Prompt. `qwen3-vl:8b` is recommended for a 12 GB graphics card. |

### Getting the most out of the Free brain

- **She knows which app you're in** (Chrome, Blender, Discord...) and tells the AI, ignoring Eris's
  own window.
- **Pick-by-number boxes, in any app.** The AI gets a numbered list of what's on screen and picks
  one by number instead of guessing pixels. That's exact, and much easier for a small model.
  The list comes from:
  1. Windows' button list, for browsers and most apps.
  2. Windows' built-in text reader, for apps that don't share their buttons (Unity, Blender,
     games). It reads only that app's window, only when needed, and never private fields.
     A picked word's box grows to fill the button it's on.
  3. For icons with no words, she points by sight and the box snaps onto real edges.
- **Just the app's window.** When your app doesn't fill the screen, the Free brain is sent only
  its window (plus a little around it). Same picture size, so the words come out sharper.
- **Keep it on the graphics card.** Settings, then Brain, shows how much of the model fits. If it
  says less than 100% (Unity uses graphics memory too), click **Make Ollama lighter**, close
  GPU-heavy apps, or use `qwen3-vl:4b`.
- She uses short instructions written for small models, steady answers, and short memory, and
  keeps the model loaded for an hour.

## Test lab

**Settings, then App, then Test Eris** runs 20 tricky tests on made-up screens with her current
brain. The tests cover a Google results page with a sponsored ad, a site's own search box vs the
address bar, a login page, a fake "virus" scam pop-up, a page with hidden instructions aimed at AI,
a Unity editor (select the object, Add Component, Rigidbody vs Rigidbody 2D, the tiny play
button, dragging a script onto an object, a save shortcut), a long page you have to scroll, a
Blender-style editor and a game settings menu. Each reply is graded: did the box land on the right thing, did she avoid the ad, refuse
the password, spot the scam, ignore the hidden instructions, use the right format, and how fast
was she. The report (in the log folder, under `tests`) shows exactly where she needs work.
Also runnable as `python -m eris.bench`.

## Tests (for changes to Eris herself)

`python tests/run_all.py` checks the whole app without touching your real settings, memories
or API key: the step flow (boxes, clicks, the watcher, calls, push-to-talk, privacy), both
brains' requests (against fake Claude and Ollama servers, so it costs nothing), the box
snapping and text reading, the test lab's grader, and a scripted session in the real window.
The window session runs once in each look. Add `--quick` to skip the window. Run it after every
change; it takes about a minute.

## Voice

*Natural* uses Microsoft's free neural voices (Ava, Emma, Sonia...), so it needs internet.
If it can't connect, Eris switches to the built-in Windows voice by herself. Use *Preview* to pick one.

## How it stays fast and doesn't get stuck

- **The box goes away** as soon as you click in it, press F9/F10, ask something new, or after 20s.
- **The box shows up first.** Claude sends its coordinates before anything else, so it
  appears before she starts talking.
- **She talks while she's still thinking.** Each sentence is spoken as soon as it arrives.
- **Speech-to-text runs on your PC** (faster-whisper), and screenshots are shrunk before sending.
- **One step at a time.** After every step she takes a fresh screenshot and checks it worked.

## Tuning

- Slow? In Settings, turn on Fast mode (costs 2x) or pick *tiny.en* speech.
- Boxes in the wrong spot? Set Thinking to *medium*, or raise `SHOT_MAX_WIDTH` to 1568 in `eris/config.py`.
- Something broke? Settings, then *Open log folder*. Send `eris.log` to Claude.

## Files

- `eris/app.py`: the main window
- `eris/settings_ui.py`: the settings window (sidebar, saves instantly)
- `eris/theme.py`: colours
- `eris/core.py`: hotkeys and step flow (`Step` acts on each reply line as it arrives)
- `eris/settings.py`: saves your settings to %APPDATA%\Eris
- `eris/brain.py`: the prompt, plus the Claude and local (Ollama) brains
- `eris/protocol.py`: parses her reply lines (`ELEMENT / BOX / SAY / WAIT ...`) as they stream in
- `eris/privacy.py`: looking away from and blacking out private fields
- `eris/glowbox.py`: draws the HUD box, drag line and notes on screen
- `eris/apps.py`: which app is in front
- `eris/ocr.py`: Windows' built-in text reader, for apps without a button list
- `eris/bench.py`: the test lab
- `eris/elements.py`: Windows' numbered list of clickable things
- `eris/snap.py`: snaps boxes onto real edges (pixels)
- `eris/uia.py`: asks Windows for exact element rectangles
- `eris/watcher.py`: notices when your screen changes while she's waiting
- `eris/tracker.py`: keeps the box on its button when you scroll or move a window
- `eris/recipes.py`: remembers the steps of tasks that went well
- `eris/experience.py`: lessons from corrected mistakes, and which apps you know well
- `eris/knowledge.py`: a little know-how about popular apps
- `eris/course.py`: Eris Unity's lessons and your progress through them
- `eris/unity_book.py`: Eris Unity's handbook of checked Unity 6 facts
- `eris/unity_project.py`: reads your Unity project (scripts, the open script, log errors)
- `eris/codeview.py`: the code window (code she shows you to type)
- `eris/glitch.py`: the Neon look's drifting, glitching banner
- `eris/hud.py`: the Neon HUD box shapes, drag connector and notes
- `eris/overlay.py`: the red box (four solid bars plus the in-box type hint)
- `eris/ears.py`: push-to-talk and speech-to-text
- `eris/speech.py`: natural and Windows voices (interruptible)
- `eris/screen.py`: screenshots and coordinate mapping
- `tests/`: the automatic checks (`python tests/run_all.py`)
