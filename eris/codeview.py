"""The code window (Eris Unity): code Eris shows you to type into your editor. Numbered
and coloured like an editor (keywords, types, strings, comments) and placed beside her
window. Click a line number to copy that line; select and Ctrl+C (or right-click) to copy
part of it; Copy all for the lot. Line numbers are never copied with the code."""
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
        self.lines = []

    def show(self, name, text):
        if not (self.win and self.win.winfo_exists()):
            self._build()
        self.win.title(f"Code  ·  {name}")
        self.name.configure(text=name)
        self.lines = text.split("\n")
        width = len(str(len(self.lines)))
        for box in (self.gutter, self.text):
            box.configure(state="normal")
            box.delete("1.0", "end")
        self.gutter.configure(width=width + 1)
        for i, line in enumerate(self.lines, 1):
            end = "\n" if i < len(self.lines) else ""
            self.gutter.insert("end", f"{i:>{width}}" + end, ("number", f"line{i}"))
            at = self.text.index("end-1c")
            self.text.insert("end", line + end)
            for a, b, tag in spans(line):
                self.text.tag_add(tag, f"{at}+{a}c", f"{at}+{b}c")
        for box in (self.gutter, self.text):
            box.configure(state="disabled")
            box.yview_moveto(0)
        self._say("Click a line number to copy that line.")
        self.win.deiconify()
        self.win.lift()

    # ---------- copying ----------
    def _copy(self, text, what):
        self.win.clipboard_clear()
        self.win.clipboard_append(text)
        self._say(f"Copied {what}.")

    def copy_line(self, n):
        if 1 <= n <= len(self.lines):
            self._copy(self.lines[n - 1].rstrip(), f"line {n}")

    def copy_selection(self, _e=None):
        try:
            picked = self.text.get("sel.first", "sel.last")
        except tk.TclError:          # nothing selected
            return "break"
        self._copy(picked, "the selection")
        return "break"

    def copy_all(self):
        self._copy("\n".join(self.lines), "all the code")

    def _clicked_number(self, event):
        n = int(self.gutter.index(f"@{event.x},{event.y}").split(".")[0])
        self.copy_line(n)
        return "break"

    def _menu(self, event):
        menu = tk.Menu(self.win, tearoff=0, bg=T.CARD, fg=T.TEXT, activebackground=T.ACCENT_DIM)
        menu.add_command(label="Copy", command=self.copy_selection)
        menu.add_command(label="Copy all", command=self.copy_all)
        menu.tk_popup(event.x_root, event.y_root)

    def _say(self, text):
        self.status.configure(text=text)

    # ---------- the window ----------
    def _scroll(self, *args):
        for box in (self.gutter, self.text):
            box.yview(*args)

    def _scrolled(self, first, last):
        self.down.set(first, last)
        self.gutter.yview_moveto(first)

    def _build(self):
        app = self.app
        win = self.win = ctk.CTkToplevel(app, fg_color=T.BG)
        w, h = 760, 620
        x = app.winfo_rootx() - w - 12
        if x < 0:
            x = app.winfo_rootx() + app.winfo_width() + 12
        win.geometry(f"{w}x{h}+{max(0, x)}+{max(0, app.winfo_rooty())}")
        win.minsize(360, 240)
        win.after(50, lambda: tint_titlebar(win))
        head = ctk.CTkFrame(win, fg_color="transparent")
        head.pack(fill="x", padx=16, pady=(14, 6))
        ctk.CTkButton(head, text="Copy all", width=80, height=30, corner_radius=T.r(8), font=font(12),
                      fg_color=T.CARD_2, hover_color=T.BORDER, text_color=T.TEXT,
                      command=self.copy_all).pack(side="right", anchor="n")
        words = ctk.CTkFrame(head, fg_color="transparent")
        words.pack(side="left", fill="x", expand=True)
        ctk.CTkLabel(words, text="CODE", font=font(10, "bold"), text_color=T.ACCENT, anchor="w").pack(fill="x")
        self.name = ctk.CTkLabel(words, text="", font=font(16, "bold"), text_color=T.TEXT, anchor="w")
        self.name.pack(fill="x")
        self.status = ctk.CTkLabel(words, text="", font=font(12), text_color=T.MUTED, anchor="w")
        self.status.pack(fill="x")
        frame = ctk.CTkFrame(win, fg_color=T.CARD, corner_radius=T.r(10))
        frame.pack(fill="both", expand=True, padx=14, pady=(4, 14))
        style = dict(bg=T.CARD, font=CODE_FONT, wrap="none", relief="flat", bd=0, pady=10,
                     highlightthickness=0, insertwidth=0, spacing1=2, spacing3=2)
        self.gutter = tk.Text(frame, fg=COLOURS["gutter"], padx=10, cursor="hand2", takefocus=0, **style)
        self.text = text = tk.Text(frame, fg=T.TEXT, padx=12, selectbackground=T.ACCENT_DIM,
                                   selectforeground=T.TEXT, inactiveselectbackground=T.ACCENT_DIM,
                                   tabs=("32p",), **style)
        self.down = ctk.CTkScrollbar(frame, command=self._scroll, button_color=T.BORDER)
        across = ctk.CTkScrollbar(frame, orientation="horizontal", command=text.xview, button_color=T.BORDER)
        text.configure(yscrollcommand=self._scrolled, xscrollcommand=across.set)
        self.down.pack(side="right", fill="y")
        across.pack(side="bottom", fill="x")
        self.gutter.pack(side="left", fill="y")
        text.pack(side="left", fill="both", expand=True)
        for tag, colour in COLOURS.items():
            text.tag_configure(tag, foreground=colour)
        self.gutter.tag_configure("number", justify="right")
        self.gutter.bind("<Button-1>", self._clicked_number)
        self.gutter.bind("<MouseWheel>", lambda e: (text.yview_scroll(int(-e.delta / 120), "units"), "break")[1])
        text.bind("<Button-1>", lambda e: text.focus_set())       # so Ctrl+C reaches it
        text.bind("<Control-c>", self.copy_selection)
        text.bind("<Control-C>", self.copy_selection)
        text.bind("<Button-3>", self._menu)
