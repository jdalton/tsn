// `s.charCodeAt(i)` in a fast loop (src/emit_c_fast.rs `strcc`): the index read from its integer shadow, the char code
// kept as an integer and used as a typed-array / array index (a myers-style bit table), one-byte and two-byte strings,
// an index past the end (NaN), a fractional and a negative index, the string changing inside the loop, rope strings.
"use strict";
function table(p: string): Uint32Array {
  const t = new Uint32Array(65536);
  for (let i = 0; i < p.length; i++) t[p.charCodeAt(i)] |= 1 << i;
  return t;
}
function myers(text: string, p: string): number {
  const peq = table(p);
  let pv = -1 >>> 0, mv = 0, score = p.length, best = score;
  const last = 1 << (p.length - 1);
  for (let j = 0; j < text.length; j++) {
    const eq = peq[text.charCodeAt(j)];
    const xv = eq | mv;
    const xh = (((eq & pv) + pv) ^ pv) | eq;
    let ph = mv | ~(xh | pv);
    let mh = pv & xh;
    if (ph & last) score++;
    if (mh & last) score--;
    ph = (ph << 1) | 1;
    mh = mh << 1;
    pv = (mh | ~(xv | ph)) >>> 0;
    mv = (ph & xv) >>> 0;
    if (score < best) best = score;
  }
  return best;
}
function sum(s: string, from: number, n: number): number {
  let t = 0;
  for (let i = from; i < from + n; i++) {
    const c = s.charCodeAt(i);
    t += c === c ? c : -1; // NaN past the end
  }
  return t;
}
function counts(s: string): number[] {
  const a: number[] = new Array(256).fill(0);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 256) a[c]++;
    else a[0]++;
  }
  return a;
}
function stepped(s: string, step: number): number {
  let t = 0;
  for (let i = 0; i < s.length; i += step) t = (t * 31 + s.charCodeAt(i)) | 0;
  return t;
}
function swap(a: string, b: string): number {
  let s = a, t = 0;
  for (let i = 0; i < 40; i++) {
    t += s.charCodeAt(i % 10);
    if (i === 20) s = b;
  }
  return t;
}
// the loop index a double (from Math calls on parameters), walking down, the char code a typed-array index
function down(text: string, peq: Uint32Array, from: number, to: number): number {
  let h = 0;
  for (let s = Math.min(text.length - 1, from); s >= Math.max(0, to); s--) {
    const eq = peq[text.charCodeAt(s)] | 0;
    h = (h * 33 + eq + s) | 0;
  }
  return h;
}
let words = "";
for (let i = 0; i < 300; i++) words += String.fromCharCode(97 + ((i * 7) % 26));
console.log(myers(words, "hello"), myers(words, "ahovc"), myers("x".repeat(50) + "pattern", "pattern"));
console.log(myers("héllo wörld ŝtring", "wörld"), myers("日本語のテキスト", "テキ"));
console.log(sum("abcdef", 0, 6), sum("abcdef", 3, 6), sum("abcdef", -2, 4), sum("ŝabc", 0, 5));
const c = counts(words + "Ω");
console.log(c[97], c[98], c[122], c[0], c.reduce((x, y) => x + y, 0));
console.log(stepped(words, 1), stepped(words, 3), stepped("ab", 0.5), stepped("日本", 1));
console.log(swap("0123456789", "abcdefghij"), swap("0123456789", "ŝŝŝŝŝŝŝŝŝŝ"));
const parts: string[] = [];
for (let i = 0; i < 50; i++) parts.push("p" + i);
const rope = parts.join("") + words;
console.log(sum(rope, 0, rope.length), stepped(rope, 2), myers(rope, "p49ab"));
const pq = table("abcxyz");
console.log(down(words, pq, 1000, 0), down(words, pq, 10.5, 2.5), down("ŝabcŝ", pq, 10, -3), down(rope, pq, 1e9, 100), down("", pq, 5, 0));
