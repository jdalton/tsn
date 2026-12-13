# A minimal VT/xterm screen model for comparing a TUI's screens (tools/pi/v2-e2e.sh): feed() the pty output bytes,
# text() gives the visible screen (rows joined by newlines, trailing blanks dropped). Handles what pi's TUI emits:
# printable text (wide characters take two cells), CR / LF / BS / TAB, cursor moves (CUU CUD CUF CUB CNL CPL CHA VPA CUP),
# erase (ED EL ECH), insert / delete (ICH DCH IL DL), scroll region (DECSTBM) and scrolling (SU SD IND RI NEL),
# save / restore cursor (DECSC DECRC, CSI s / u), the alternate screen (?47 / ?1047 / ?1049); colours, modes, OSC and
# other sequences are consumed and ignored.
import unicodedata

class Screen:
    def __init__(self, rows=24, cols=80):
        self.rows, self.cols = rows, cols
        self.main = self._blank_grid()
        self.alt = self._blank_grid()
        self.grid = self.main
        self.x = self.y = 0
        self.saved = (0, 0)
        self.top, self.bot = 0, rows - 1
        self.state = "text"; self.buf = ""; self.pending = b""

    def _blank_grid(self):
        return [[" "] * self.cols for _ in range(self.rows)]

    def text(self):
        return "\n".join("".join(c for c in r if c is not None).rstrip() for r in self.grid).rstrip("\n")

    def _scroll_up(self, n=1):
        for _ in range(n):
            del self.grid[self.top]
            self.grid.insert(self.bot, [" "] * self.cols)

    def _scroll_down(self, n=1):
        for _ in range(n):
            del self.grid[self.bot]
            self.grid.insert(self.top, [" "] * self.cols)

    def _lf(self):
        if self.y == self.bot: self._scroll_up()
        elif self.y < self.rows - 1: self.y += 1

    def _put(self, ch):
        w = 2 if unicodedata.east_asian_width(ch) in ("W", "F") else (0 if unicodedata.combining(ch) else 1)
        if w == 0: return
        if self.x + w > self.cols:
            self.x = 0; self._lf()
        row = self.grid[self.y]
        row[self.x] = ch
        if w == 2 and self.x + 1 < self.cols: row[self.x + 1] = None
        self.x += w
        if self.x >= self.cols: self.x = self.cols  # pending wrap

    def feed(self, data: bytes):
        # keep an incomplete UTF-8 tail for the next call
        raw = self.pending + data
        cut = len(raw)
        while cut > 0 and (raw[cut - 1] & 0xC0) == 0x80: cut -= 1
        if cut > 0 and raw[cut - 1] >= 0xC0:
            need = 2 if raw[cut - 1] < 0xE0 else 3 if raw[cut - 1] < 0xF0 else 4
            if len(raw) - (cut - 1) < need: cut -= 1
            else: cut = len(raw)
        else: cut = len(raw)
        self.pending = raw[cut:]
        for ch in raw[:cut].decode("utf-8", "replace"):
            self._char(ch)

    def _char(self, ch):
        st = self.state
        if st == "text":
            if ch == "\x1b": self.state = "esc"
            elif ch == "\r": self.x = 0
            elif ch == "\n" or ch == "\x0b" or ch == "\x0c": self._lf()
            elif ch == "\b": self.x = max(0, min(self.x, self.cols - 1) - 1)
            elif ch == "\t": self.x = min(self.cols - 1, (self.x // 8 + 1) * 8)
            elif ch < " " or ch == "\x7f": pass
            else:
                if self.x >= self.cols: self.x = 0; self._lf()
                self._put(ch)
        elif st == "esc":
            self.state = "text"
            if ch == "[": self.state = "csi"; self.buf = ""
            elif ch == "]": self.state = "osc"; self.buf = ""
            elif ch in "P_^X": self.state = "str"
            elif ch in "()*+#%": self.state = "esc1"
            elif ch == "7": self.saved = (self.x, self.y)
            elif ch == "8": self.x, self.y = self.saved
            elif ch == "D": self._lf()
            elif ch == "E": self.x = 0; self._lf()
            elif ch == "M":
                if self.y == self.top: self._scroll_down()
                elif self.y > 0: self.y -= 1
            elif ch == "c": self.__init__(self.rows, self.cols)
        elif st == "esc1": self.state = "text"
        elif st in ("osc", "str"):
            if ch == "\x07": self.state = "text"
            elif ch == "\x1b": self.state = st + "esc"
        elif st in ("oscesc", "stresc"):
            self.state = "text" if ch == "\\" else st[:-3]
        elif st == "csi":
            if "\x40" <= ch <= "\x7e":
                self.state = "text"; self._csi(self.buf, ch)
            else: self.buf += ch

    def _csi(self, p, f):
        priv = p[:1] if p[:1] in "?<>=" else ""
        body = p[len(priv):]
        nums = [int(x) if x.isdigit() else 0 for x in body.split(";")] if body else []
        def n(i=0, d=1):
            v = nums[i] if i < len(nums) else 0
            return v if v else d
        cx = min(self.x, self.cols - 1)
        if priv == "?":
            if f in "hl" and any(m in (47, 1047, 1049) for m in nums):
                on = f == "h"
                if on and self.grid is self.main:
                    if 1049 in nums: self.saved = (self.x, self.y)
                    self.alt = self._blank_grid(); self.grid = self.alt
                elif not on and self.grid is self.alt:
                    self.grid = self.main
                    if 1049 in nums: self.x, self.y = self.saved
            return
        if priv: return
        if f == "A": self.y = max(self.top if self.y >= self.top else 0, self.y - n()); self.x = cx
        elif f == "B": self.y = min(self.bot if self.y <= self.bot else self.rows - 1, self.y + n()); self.x = cx
        elif f == "C": self.x = min(self.cols - 1, cx + n())
        elif f == "D": self.x = max(0, cx - n())
        elif f == "E": self.y = min(self.rows - 1, self.y + n()); self.x = 0
        elif f == "F": self.y = max(0, self.y - n()); self.x = 0
        elif f == "G" or f == "`": self.x = min(self.cols - 1, n() - 1)
        elif f == "d": self.y = min(self.rows - 1, n() - 1)
        elif f in "Hf": self.y = min(self.rows - 1, n(0) - 1); self.x = min(self.cols - 1, n(1) - 1)
        elif f == "J":
            m = nums[0] if nums else 0
            if m == 0:
                self.grid[self.y][cx:] = [" "] * (self.cols - cx)
                for r in range(self.y + 1, self.rows): self.grid[r] = [" "] * self.cols
            elif m == 1:
                for r in range(self.y): self.grid[r] = [" "] * self.cols
                self.grid[self.y][:cx + 1] = [" "] * (cx + 1)
            else:
                for r in range(self.rows): self.grid[r] = [" "] * self.cols
        elif f == "K":
            m = nums[0] if nums else 0
            row = self.grid[self.y]
            if m == 0: row[cx:] = [" "] * (self.cols - cx)
            elif m == 1: row[:cx + 1] = [" "] * (cx + 1)
            else: self.grid[self.y] = [" "] * self.cols
        elif f == "X":
            k = min(n(), self.cols - cx); self.grid[self.y][cx:cx + k] = [" "] * k
        elif f == "@":
            row = self.grid[self.y]; k = min(n(), self.cols - cx)
            row[cx:cx] = [" "] * k; del row[self.cols:]
        elif f == "P":
            row = self.grid[self.y]; k = min(n(), self.cols - cx)
            del row[cx:cx + k]; row.extend([" "] * k)
        elif f in "LM" and self.top <= self.y <= self.bot:
            for _ in range(n()):
                if f == "L": del self.grid[self.bot]; self.grid.insert(self.y, [" "] * self.cols)
                else: del self.grid[self.y]; self.grid.insert(self.bot, [" "] * self.cols)
            self.x = 0
        elif f == "S": self._scroll_up(n())
        elif f == "T": self._scroll_down(n())
        elif f == "r":
            t = n(0) - 1; b = n(1, self.rows) - 1
            if 0 <= t < b < self.rows: self.top, self.bot = t, b
            else: self.top, self.bot = 0, self.rows - 1
            self.x = self.y = 0
        elif f == "s": self.saved = (self.x, self.y)
        elif f == "u": self.x, self.y = self.saved
