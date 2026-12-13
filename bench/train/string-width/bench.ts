// string-width (+ strip-ansi, ansi-regex, get-east-asian-width, emoji-regex): display widths of generated terminal lines
// mixing ASCII, CJK, emoji sequences, combining marks and ANSI escapes; the lines are also padded into a table.
import stringWidth from "string-width";
import ansiRegex from "ansi-regex";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const parts = ["中文", "日本語", "한국어", "ｆｕｌｌ", "é", "é", "👍", "👨‍👩‍👧", "🇯🇵", "\u001b[31m", "\u001b[1;4;38;5;200m", "\u001b[0m", "\u001b]8;;https://example.com\u0007", "\t", "→", "a​b", "ｱｲｳ", "✔", "░▒▓", "…"];
function cell(): string { let s = ""; const n = 1 + rnd(8); for (let i = 0; i < n; i++) s += rnd(3) == 0 ? parts[rnd(parts.length)] : word() + (rnd(2) == 0 ? " " : ""); return s; }
let h = 26, total = 0, wide = 0, escapes = 0, tableBytes = 0;
const re = ansiRegex();
for (let r = 0; r < 12000; r++) {
  const cells = [cell(), cell(), cell(), cell()];
  const widths = cells.map((c) => stringWidth(c));
  const amb = stringWidth(cells[0], { ambiguousIsNarrow: false }), raw = stringWidth(cells[1], { countAnsiEscapeCodes: true });
  total += widths[0] + widths[1] + widths[2] + widths[3]; wide += amb - widths[0] + raw - widths[1];
  const m = cells.join("").match(re); if (m) escapes += m.length;
  let row = "|";
  for (let c = 0; c < 4; c++) row += " " + cells[c] + " ".repeat(Math.max(0, 28 - widths[c])) + " |";
  tableBytes += row.length; h = hash(h, widths.join() + row.replace(re, "").length);
}
console.log("total", total, "wide", wide, "escapes", escapes, "bytes", tableBytes, "hash", h);
