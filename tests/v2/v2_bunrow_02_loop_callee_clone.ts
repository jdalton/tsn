// A loop-free function a loop calls, with declared parameter types, gets a declared clone (src/predict_pspec.rs `pays`,
// pspec_lc): its whole gain is per iteration of the caller's loop. The clone runs only when the arguments have the declared
// kinds; a call with other values (here through `any`) runs the generic body, with JS's results (string concatenation,
// NaN, ToInt32 of a string).
const REMAP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
function slotOf(text: string, start: number, length: number): number {
  const c0 = text.charCodeAt(start);
  const c1 = text.charCodeAt(start + 1);
  const c2 = text.charCodeAt(start + length - 2);
  const c3 = text.charCodeAt(start + length - 1);
  if ((c0 | c1 | c2 | c3) > 127) return -1;
  const key = (c0 << 25) | (c1 << 18) | (c2 << 11) | (REMAP[c3 & 15] << 5) | length;
  return (Math.imul(key, 0x9e3779b1) >>> 16) % 1021;
}
function score(tf: number, n: number, total: number, len: number, avg: number): number {
  const idf = Math.log(1 + (total - n + 0.5) / (n + 0.5));
  return idf * (tf * 2.2) / (tf + 1.2 * (1 - 0.75 + (0.75 * len) / avg));
}
const text = "the quick brown fox &amp; jumps over the lazy dog &lt;tag&gt; €uro ünïcode";
let acc = 0;
for (let i = 0; i + 4 < text.length; i++) acc = (acc * 31 + slotOf(text, i, 2 + (i % 5))) | 0;
console.log(acc);
let s = 0;
for (let d = 1; d < 200; d++) s += score(d % 7, (d % 13) + 1, 200, 10 + (d % 9), 13.5);
console.log(s.toFixed(10));
// other kinds of arguments: the generic body
const anyStart: any = "3";
const anyLen: any = { valueOf: () => 4 };
console.log(slotOf(text, anyStart, 4), slotOf(text, 3, anyLen), slotOf(text, NaN, 4), slotOf("ab", 0, 2));
const anyTf: any = "2";
console.log(score(anyTf, 1, 10, 3, 2), score(1, 1, 10, 3, 0), String(score(NaN, 1, 1, 1, 1)));
for (let i = 0; i < 3; i++) console.log(slotOf(text, (i ? i : "1") as any, 3), score(i, i + 1, 9, i ? 2 : ("5" as any), 4).toFixed(6));
