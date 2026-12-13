// xregexp: named capture, unicode classes, x flag, XRegExp.exec / replace / matchRecursive / forEach / build over generated text.
import XRegExp from "xregexp";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const date = XRegExp("(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})", "g");
const word = XRegExp("\\p{L}+", "g");
const ident = XRegExp(`(?x) ^ (?<name> [a-z_]\\w* ) \\s* = \\s* (?<val> \\d+ ) $`, "i");
const words = ["alpha", "beta", "café", "naïve", "gamma", "δελτα", "x_1", "y_22", "foo"];
let h = 1, acc = 0;
for (let i = 0; i < 8000; i++) {
  const parts: string[] = [];
  for (let j = 0; j < 6; j++) parts.push(rnd(3) == 0 ? (2000 + rnd(30)) + "-" + String(1 + rnd(12)).padStart(2, "0") + "-" + String(1 + rnd(28)).padStart(2, "0") : words[rnd(words.length)]);
  const text = parts.join(" ") + " (a [b {c} d] e) {x {y}}";
  XRegExp.forEach(text, date, (m: any) => { acc += +m.groups.year + +m.groups.month; });
  const ws = XRegExp.match(text, word, "all") as string[]; acc += ws.length;
  h = hash(h, XRegExp.replace(text, date, "${day}/${month}/${year}", "all"));
  for (const m of XRegExp.matchRecursive(text, "\\(", "\\)", "g", { valueNames: ["between", "left", "match", "right"] }) as any[]) h = hash(h, m.name + m.value);
  const id = ident.exec(words[rnd(words.length)] + " = " + rnd(100)); if (id) acc += +id[2];
  h = hash(h, XRegExp.escape(parts[0]) + XRegExp.split(text, /\s+/).length);
}
const comb = XRegExp.build("({{a}}|{{b}})+", { a: /foo/, b: XRegExp("ba[rz]") }, "g");
console.log("acc", acc, "hash", h, XRegExp.replace("foo bar baz foobar", comb, "<$1>"), XRegExp.version);
