"""Eris settings. Change things here."""

# --- Brain (Claude) ---
BRAIN = "claude"        # "claude" (best), "claude-cheap" (Haiku, ~40x cheaper), "local" (free, Ollama)
API_KEY = ""            # set in the app: Settings -> API key
MODEL = "claude-opus-5-5"
CHEAP_MODEL = "claude-haiku-5-5"
LOCAL_MODEL = "qwen3-vl:8b"    # any Ollama vision model (see LOCAL_MODELS for good ones)
OLLAMA_URL = "http://localhost:11434"
LOCAL_MODELS = [   # (name, download size, what it's like) - shown in Settings
    ("qwen3-vl:8b", "6 GB", "Recommended. Smartest and best at finding things on screen."),
    ("qwen2.5vl:7b", "6 GB", "The older one. Good, a bit less accurate."),
    ("qwen3-vl:4b", "3.3 GB", "Fastest and lightest. Less accurate. Good if Unity needs the memory."),
]
EFFORT = "low"          # low = fastest replies. Try "medium" if steps get sloppy.
FAST_MODE = False       # True = up to ~2.5x faster output, but costs 2x per token.
MAX_TOKENS = 8000        # room for her (hidden) thinking plus the reply (and any code she shows)

# --- Keys (hold TALK_KEY while speaking) ---
TALK_KEY = "f8"         # hold to talk
NEXT_KEY = "f9"         # "I did it" -> next step (for steps that aren't a click)
CANCEL_KEY = "f10"      # stop everything, clear the box

# --- Red box ---
BOX_COLOR = "#ff2a3d"
BOX_STYLE = "neon"       # "neon" (the glowing HUD box) or "bars" (plain, works everywhere)
BOX_WIDTH = 4
BOX_PADDING = 4         # px of extra room around the target
BOX_TIMEOUT = 20        # seconds before the box hides itself no matter what
CLICK_SLOP = 12         # px: a click this close to the box still counts
SETTLE_DELAY = 0.2      # seconds before the first check after your click (then it watches until it settles)

# --- Screenshots ---
SHOT_MAX_WIDTH = 1280   # downscale before sending (smaller = faster upload)
SHOT_JPEG_QUALITY = 70

# --- Speech to text (runs locally) ---
WHISPER_MODEL = "base.en"   # "tiny.en" is faster, "small.en" is more accurate
WHISPER_HINT = ("Unity, Rigidbody, Rigidbody 2D, Inspector, Hierarchy, GameObject, prefab, "
                "collider, Box Collider, script, C#, Add Component, Scene view, Game view, Project window")

# --- Voice ---
VOICE_ON = True
VOICE_VOLUME = 80       # 0-100
ACK = True              # a quick "on it" the moment she hears you
VOICE_ENGINE = "natural"   # "natural" (free neural voice, needs internet) or "windows"
VOICE_NAME = "en-US-AvaNeural"
VOICE_RATE = 1          # Windows voice speed: -10 (slow) .. 10 (fast)

PRIVACY = True          # look away from password/email/card fields, black them out
PRIVATE_APPS = ["1Password", "Bitwarden", "KeePass", "LastPass", "Dashlane",
                "NordPass", "Proton Pass", "Authenticator", "Credential Manager"]
USE_UIA = True          # ask Windows for exact element edges (browsers, most apps)
OCR = True              # read the words on screen in apps that don't share their buttons
ELEMENTS = True         # give the AI Windows' numbered list of clickable things (exact boxes)
REFINE = True           # zoom in to snap the box exactly onto the target
WATCH = True            # watch the screen while waiting and react to what you do
WINDOW_ONLY = True      # send just the app's window (when it doesn't fill its screen): quicker, and
                        # she can't mix it up with things on your other screens
GLITCH = True            # a glitch in the banner now and then
AHEAD = True            # future sight: work out the next step while you do this one
TRACK = True            # the box follows its button when you scroll or move the window
BOX_IN_RECORDINGS = False   # show the box in screen recordings / shares (it then also shows
                            # up in her own screenshots, so it's off by default)
PANEL_ON_TOP = False    # keep the Eris window above other windows

# --- Updates (GitHub "owner/repo"; the app checks it on startup) ---
UPDATE_REPO = "nameAv/eris"
UPDATE_BRANCH = "main"
UPDATES = "ask"         # "ask": check on startup and show the Update button. "off": only when you check

# --- Mode ---
MODE = "guide"          # "guide" (Eris: help with anything) or "unity" (Eris Unity: teaches you
                        # to make your own game in Unity, and never makes it for you)

UNITY_VERSION = ""      # the Unity version she last saw in its title bar (Eris Unity teaches that one)

# --- Eris herself ---
VIBE = "friendly"       # "calm", "friendly" or "cheeky"
USER_NAME = ""          # what she calls you

MAX_STEPS = 20          # safety limit per task (a lesson in Eris Unity gets three times this)
