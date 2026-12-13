// Random compare against Node (1): build strings at random from a small alphabet containing various scripts and lone surrogate code units, call methods at random, and print results by code unit.
let seed = 20241203;
function rnd(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor(seed / 65536) % n;
}
function hex(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16) + ".";
  return out;
}
const alphabet: string[] = ["a", "b", " ", "é", "中", "😀", "\uD83D", "\uDE00", "𝒳", "ß", "Σ", "￿", "", "x", "\n", "ǅ", "　"];
function mk(maxLen: number): string {
  const n = rnd(maxLen + 1);
  let s = "";
  for (let i = 0; i < n; i++) s += alphabet[rnd(alphabet.length)];
  return s;
}
function arg(len: number): number {
  const k = rnd(10);
  if (k === 0) return -rnd(len + 3);
  if (k === 1) return len + rnd(3);
  if (k === 2) return NaN;
  if (k === 3) return rnd(len + 1) + 0.5;
  if (k === 4) return -0.5;
  return rnd(len + 1);
}
for (let round = 0; round < 4000; round++) {
  const s = mk(round % 7 === 0 ? 300 : 20);
  const t = mk(3);
  const a = arg(s.length);
  const b = arg(s.length);
  const op = rnd(24);
  let r = "";
  if (op === 0) r = hex(s.slice(a, b));
  else if (op === 1) r = hex(s.substring(a, b));
  else if (op === 2) r = hex(s.substr(a, b));
  else if (op === 3) r = hex(s.charAt(a));
  else if (op === 4) r = "" + s.charCodeAt(a);
  else if (op === 5) r = "" + s.codePointAt(a);
  else if (op === 6) r = "" + s.indexOf(t, a);
  else if (op === 7) r = "" + s.lastIndexOf(t, a);
  else if (op === 8) r = "" + s.includes(t, a);
  else if (op === 9) r = "" + s.startsWith(t, a);
  else if (op === 10) r = "" + s.endsWith(t, a);
  else if (op === 11) r = hex(s.padStart(a, t));
  else if (op === 12) r = hex(s.padEnd(a, t));
  else if (op === 13) r = hex(t.repeat(rnd(5)));
  else if (op === 14) r = s.split(t).map((x) => hex(x)).join("|");
  else if (op === 15) r = s.split("").map((x) => hex(x)).join("|");
  else if (op === 16) r = hex(s.trim()) + "/" + hex(s.trimStart()) + "/" + hex(s.trimEnd());
  else if (op === 17) r = hex(s.toUpperCase()) + "/" + hex(s.toLowerCase());
  else if (op === 18) r = "" + (s < t) + (s > t) + (s <= t) + (s >= t) + (s === t);
  else if (op === 19) r = [...s].map((x) => hex(x)).join("|");
  else if (op === 20) r = hex(s.replace(t, "[$&]")) + "/" + hex(s.replaceAll(t, "<$`>"));
  else if (op === 21) {
    const c = s.at(a);
    r = c === undefined ? "undef" : hex(c);
  } else if (op === 22) {
    const c = s[rnd(s.length + 2)];
    r = c === undefined ? "undef" : hex(c);
  } else {
    let q = "";
    for (const ch of s) q += hex(ch) + "|";
    r = q;
  }
  console.log(round, op, s.length, r);
}
