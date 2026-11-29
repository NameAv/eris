"""The code window (Eris Unity): code Eris shows you to type into your editor yourself.
Read-only, numbered and coloured like an editor (keywords, types, strings, comments), and
placed beside her window so you can read it while you type."""
import re
import sys
import tkinter as tk

import customtkinter as ctk

from . import theme as T
from .theme import font, tint_titlebar

CODE_FONT = ("Consolas" if sys.platform == "win32" else "DejaVu Sans Mono", 12)
KEYWORDS = set("""abstract as async await base bool break byte case catch char class const continue
decimal default delegate do double else enum event explicit extern false finally fixed float for
foreach get goto if implicit in int interface internal is lock long namespace new null object
operator out override params private protected public readonly ref return sbyte sealed set short
sizeof static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort
using var virtual void volatile while yield""".split())
TOKENS = re.compile(r'(?P<comment>//.*)|(?P<string>@?\$?"(?:[^"\\]|\\.)*")|(?P<number>\b\d+(?:\.\d+)?f?\b)'
                    r'|(?P<attribute>\[[A-Z]\w*(?:\(.*?\))?\])|(?P<word>\b[A-Za-z_]\w*\b)')
COLOURS = {"keyword": "#ff5b68", "type": "#ffb3a8", "string": T.GOLD, "comment": "#8fae8b",
           "number": "#d7a6ff", "attribute": "#7fd0ff", "gutter": "#6b3a3a"}


def spans(line):
    """(start, end, tag) for the coloured parts of one line of C#."""
    out = []
    for m in TOKENS.finditer(line):
        kind = m.lastgroup
        if kind == "word":
            word = m.group()
            kind = "keyword" if word in KEYWORDS else "type" if word[:1].isupper() else None
        if kind:
            out.append((m.start(), m.end(), kind))
    return out


class CodeWindow:
    def __init__(self, app):
        self.app = app
        self.win = None

    def show(self, name, text):
        if not (self.win and self.win.winfo_exists()):
            self._build()
        self.win.title(f"Code  ·  {name}")
        self.name.configure(text=name)
        box = self.text
        box.configure(state="normal")
        box.delete("1.0", "end")
        lines = text.split("\n")
        width = len(str(len(lines)))
        for i, line in enumerate(lines, 1):
            box.insert("end", f"{i:>{width}}   ", "gutter")
            at = box.index("end-1c")
            box.insert("end", line + ("\n" if i < len(lines) else ""))
            for a, b, tag in spans(line):
                box.tag_add(tag, f"{at}+{a}c", f"{at}+{b}c")
        box.configure(state="disabled")
        box.yview_moveto(0)
        self.win.deiconify()
        self.win.lift()

    def _build(self):
        app = self.app
        win = self.win = ctk.CTkToplevel(app, fg_color=T.BG)
        w, h = 620, 600
        x = app.winfo_rootx() - w - 12
        if x < 0:
            x = app.winfo_rootx() + app.winfo_width() + 12
        win.geometry(f"{w}x{h}+{max(0, x)}+{max(0, app.winfo_rooty())}")
        win.minsize(360, 240)
        win.after(50, lambda: tint_titlebar(win))
        head = ctk.CTkFrame(win, fg_color="transparent")
        head.pack(fill="x", padx=16, pady=(14, 6))
        ctk.CTkLabel(head, text="CODE", font=font(10, "bold"), text_color=T.ACCENT).pack(anchor="w")
        self.name = ctk.CTkLabel(head, text="", font=font(16, "bold"), text_color=T.TEXT, anchor="w")
        self.name.pack(fill="x")
        ctk.CTkLabel(head, text="Type this into your editor yourself; the comments explain each part.",
                     font=font(12), text_color=T.MUTED, anchor="w").pack(fill="x")
        frame = ctk.CTkFrame(win, fg_color=T.CARD, corner_radius=T.r(10))
        frame.pack(fill="both", expand=True, padx=14, pady=(4, 14))
        text = self.text = tk.Text(frame, bg=T.CARD, fg=T.TEXT, font=CODE_FONT, wrap="none", relief="flat",
                                   bd=0, padx=12, pady=10, highlightthickness=0, insertwidth=0,
                                   selectbackground=T.ACCENT_DIM, spacing1=2, spacing3=2, tabs=("32p",))
        down = ctk.CTkScrollbar(frame, command=text.yview, button_color=T.BORDER)
        across = ctk.CTkScrollbar(frame, orientation="horizontal", command=text.xview, button_color=T.BORDER)
        text.configure(yscrollcommand=down.set, xscrollcommand=across.set)
        down.pack(side="right", fill="y")
        across.pack(side="bottom", fill="x")
        text.pack(fill="both", expand=True)
        for tag, colour in COLOURS.items():
            text.tag_configure(tag, foreground=colour)
