"""Draws Eris's icon (eris.ico) for the window, the taskbar and the desktop shortcut, in
the neon HUD look: a black disc, a glowing red ring with HUD ticks, a white E. It's
drawn on your PC; when this file changes in an update, the icon is drawn again."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ICO = Path(__file__).with_name("eris.ico")
RED = (255, 34, 54)
SIZES = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]


def _font(size):
    for name in ("bahnschrift.ttf", "segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"):
        try:
            font = ImageFont.truetype(name, size)
            if name == "bahnschrift.ttf":
                font.set_variation_by_name("Bold")
            return font
        except (OSError, ValueError):
            continue
    return ImageFont.load_default()


def draw(s=256):
    """The icon as an RGBA picture, s pixels square."""
    k = s / 256
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((18 * k, 18 * k, s - 18 * k, s - 18 * k), outline=RED + (255,), width=int(22 * k))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(9 * k)))
    d = ImageDraw.Draw(img)
    d.ellipse((20 * k, 20 * k, s - 20 * k, s - 20 * k), fill=(6, 2, 4, 255), outline=RED + (255,), width=int(14 * k))
    for a in (-30, 150):                         # two HUD arcs just inside the ring
        d.arc((44 * k, 44 * k, s - 44 * k, s - 44 * k), a, a + 60, fill=RED + (170,), width=max(1, int(5 * k)))
    d.text((s / 2, s / 2 + 2 * k), "E", fill=(255, 255, 255, 255), font=_font(int(140 * k)), anchor="mm")
    return img


def speaker(on=True, s=72):
    """A small speaker for the volume button: with sound waves, or crossed out when muted."""
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k, white, w = s / 72, (235, 230, 232, 255), max(2, int(s / 12))
    d.polygon([(10 * k, 27 * k), (22 * k, 27 * k), (36 * k, 14 * k), (36 * k, 58 * k),
               (22 * k, 45 * k), (10 * k, 45 * k)], fill=white)
    if on:
        for r in (12, 22):
            d.arc((36 * k - r * k, 36 * k - r * k, 36 * k + r * k + 8 * k, 36 * k + r * k),
                  -50, 50, fill=RED + (255,), width=w)
    else:
        d.line((46 * k, 26 * k, 64 * k, 46 * k), fill=RED + (255,), width=w)
        d.line((64 * k, 26 * k, 46 * k, 46 * k), fill=RED + (255,), width=w)
    return img


def target(on=False, s=72):
    """The "look at this window" button: crosshairs, red when a window is pinned."""
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = s / 72
    colour = RED + (255,) if on else (235, 230, 232, 255)
    w = max(2, int(s / 14))
    d.ellipse((16 * k, 16 * k, 56 * k, 56 * k), outline=colour, width=w)
    for a, b in (((36, 6), (36, 24)), ((36, 48), (36, 66)), ((6, 36), (24, 36)), ((48, 36), (66, 36))):
        d.line((a[0] * k, a[1] * k, b[0] * k, b[1] * k), fill=colour, width=w)
    d.ellipse((32 * k, 32 * k, 40 * k, 40 * k), fill=colour)
    return img


def gear(s=72):
    """The settings button: a gear."""
    import math
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k, c = s / 72, s / 2
    white = (235, 230, 232, 255)
    teeth = []
    for i in range(16):                       # 8 teeth: outer and inner points in turn
        a = math.pi * 2 * i / 16
        r = (30 if i % 2 == 0 else 23) * k
        for da in (-0.13, 0.13):
            teeth.append((c + r * math.cos(a + da), c + r * math.sin(a + da)))
    d.polygon(teeth, fill=white)
    d.ellipse((c - 10 * k, c - 10 * k, c + 10 * k, c + 10 * k), fill=(0, 0, 0, 0))
    return img


def make():
    draw().save(ICO, sizes=SIZES)
    return ICO


def path():
    """The icon file, drawn again if it's missing or older than this design."""
    try:
        fresh = ICO.exists() and ICO.stat().st_mtime >= Path(__file__).stat().st_mtime
    except OSError:
        fresh = False
    return ICO if fresh else make()


if __name__ == "__main__":
    print(make())
