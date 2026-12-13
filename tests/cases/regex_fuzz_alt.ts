// Differential regex check: deterministic random patterns (alternations, classes, quantifiers, groups, lookaheads, anchors) and subjects.
// Guards the first-character filters on both branches of split opcodes (rt/third_party/libregexp, "tsn:" changes): results must equal Node's.
// Prints a hash over all exec results plus every 250th line.
let seed = 12345;
function rnd(n: number): number { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); }
const atoms = ["a", "b", "c", "ab", "\\d", "\\w", "\\s", "[ab]", "[^a]", "[a-c]", ".", "x", "\\b", "^", "$", "(?=a)", "(?!b)", "\\.", "-", "aa"];
function gen(depth: number): string {
  const k = rnd(depth > 2 ? 4 : 9);
  if (k <= 3) return atoms[rnd(atoms.length)];
  if (k === 4) { const n = 2 + rnd(5); const parts: string[] = []; for (let i = 0; i < n; i++) parts.push(gen(depth + 1)); return "(" + parts.join("|") + ")"; }
  if (k === 5) return gen(depth + 1) + gen(depth + 1);
  if (k === 6) return "(?:" + gen(depth + 1) + ")" + ["*", "+", "?", "*?", "{1,2}"][rnd(5)];
  if (k === 7) return "(" + gen(depth + 1) + ")";
  const n = 3 + rnd(8); const parts: string[] = []; for (let i = 0; i < n; i++) parts.push("(" + gen(depth + 1) + ")"); return parts.join("|");
}
const alpha = "abcx .-1_\n";
let out = 0;
let h = 2166136261;
let hits = 0;
for (let t = 0; t < 4000; t++) {
  const src = gen(0);
  const flags = ["", "g", "i", "m", "gi"][rnd(5)];
  const re = new RegExp(src, flags);
  let s = "";
  const len = rnd(14);
  for (let i = 0; i < len; i++) s += alpha[rnd(alpha.length)];
  const m = re.exec(s);
  let line = src + " /" + flags + " " + JSON.stringify(s) + " => ";
  if (m) {
    const gs: string[] = [];
    for (let i = 0; i < m.length; i++) gs.push(m[i] === undefined ? "u" : JSON.stringify(m[i]));
    line += m.index + " " + gs.join(",") + " li=" + re.lastIndex;
    hits++;
  } else line += "null";
  for (let i = 0; i < line.length; i++) h = Math.imul(h ^ line.charCodeAt(i), 16777619) >>> 0;
  if (t % 250 === 0) console.log(line);
  out++;
}
console.log("done", out, "matches", hits, "hash", h);
