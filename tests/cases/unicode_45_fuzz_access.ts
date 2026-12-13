// Random compare against Node (2): sequential, reverse, interleaved, random access, slicing, and search over random strings of several thousand code units (with varying ASCII proportions).
let seed = 31337;
function rnd(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor(seed / 65536) % n;
}
const alphabet: string[] = ["a", "b", " ", "é", "中", "😀", "\uD83D", "\uDE00", "𝒳", "ß", "x", "0", "1", ","];
function mk(n: number, asciiBias: number): string {
  let s = "";
  for (let i = 0; i < n; i++) s += rnd(100) < asciiBias ? "abcdefghij"[rnd(10)] : alphabet[rnd(alphabet.length)];
  return s;
}
function hex(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16) + ".";
  return out;
}
for (let round = 0; round < 25; round++) {
  const len0 = rnd(3000) + 1;
  const bias = rnd(101);
  const s = mk(len0, bias);
  const n = s.length;
  let h = 0;
  for (let i = 0; i < n; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  let h2 = 0;
  for (let i = n - 1; i >= 0; i--) h2 = (h2 * 31 + s.charCodeAt(i)) % 1000000007;
  let h3 = 0;
  for (let i = 0; i < n; i++) h3 = (h3 * 31 + s.charCodeAt(i) + s.charCodeAt(n - 1 - i) * 7) % 1000000007;
  let h4 = 0;
  for (let k = 0; k < 500; k++) {
    const i = rnd(n);
    const cp = s.codePointAt(i);
    h4 = (h4 * 31 + s.charCodeAt(i) + (cp === undefined ? 0 : cp) + s.charAt(i).length) % 1000000007;
  }
  let h5 = 0;
  for (let k = 0; k < 200; k++) {
    const a = rnd(n + 1);
    const b = rnd(n + 1);
    const sub = s.slice(a, b);
    h5 = (h5 * 31 + sub.length) % 1000000007;
    if (sub.length > 0) h5 = (h5 + sub.charCodeAt(0) + sub.charCodeAt(sub.length - 1)) % 1000000007;
    const t = s.substring(a, a + 2);
    const f1 = rnd(n + 1);
    const f2 = rnd(n + 1);
    const p = s.indexOf(t, f1);
    const q = s.lastIndexOf(t, f2);
    h5 = (h5 * 31 + p + q * 3 + 10) % 1000000007;
  }
  let pos = 0, cnt = 0;
  while (true) {
    const k = s.indexOf("a", pos);
    if (k < 0) break;
    cnt += k;
    pos = k + 1;
  }
  const parts = s.split(",");
  const joined = parts.join(",");
  const up = s.toUpperCase().toLowerCase();
  console.log(round, n, h, h2, h3, h4, h5, cnt, parts.length, joined === s, joined.length, up.length, hex(s.slice(n - 3)), hex(s.slice(0, 3)));
}
