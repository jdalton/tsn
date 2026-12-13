// char codes read in loops from texts built by `s += part` (ropes; the first read flattens them, the node stays): the
// inline read takes the flat string under the rope (rt/tsn2_opt.h tsn2p_s1v); two-byte texts, reads past the end,
// a rope not flattened yet, a slice of a rope, and a rope grown again after it was read.
function build(n: number, wide: boolean): string {
  let s = "";
  for (let i = 0; i < n; i++) s += "k" + i + " = " + (wide ? "é中" : "v") + i % 7 + "\n";
  return s;
}
class Ctx { s: string; p = 0; constructor(s: string) { this.s = s; } }
function skip(ctx: Ctx): number {
  let c = 0;
  while (ctx.p < ctx.s.length && ((c = ctx.s.charCodeAt(ctx.p)) === 32 || c === 61)) ctx.p++;
  return c;
}
function scan(ctx: Ctx): number {
  let sum = 0, lines = 0;
  while (ctx.p < ctx.s.length) {
    const c = skip(ctx);
    if (c === 10) lines++;
    sum = (sum * 31 + ctx.s.charCodeAt(ctx.p) + (ctx.s.charCodeAt(ctx.p + 1) | 0)) | 0;
    ctx.p++;
  }
  return sum ^ lines;
}
function codes(s: string): number {
  let h = 0;
  for (let i = 0; i <= s.length + 1; i++) { const c = s.charCodeAt(i); h = (h * 33 + (c === c ? c : -1)) | 0; }
  return h;
}
const a = build(300, false);
console.log(a.length, scan(new Ctx(a)), scan(new Ctx(a)), codes(a));
const w = build(120, true);
console.log(w.length, scan(new Ctx(w)), codes(w));
let g = build(50, false);
console.log(codes(g));
g += "tail = 1\n";                                   // a new rope over the flattened one
console.log(codes(g), scan(new Ctx(g)));
const sl = a.slice(5, 900);
console.log(sl.length, codes(sl), scan(new Ctx(sl)));
const fresh = build(80, false);
let first = 0;
for (let i = 0; i < 3; i++) first = (first + fresh.charCodeAt(i * 10)) | 0;   // the read that flattens, in a loop
console.log(first, codes(fresh));
// two-byte flat strings (units past 0xFF, surrogate pairs) read inline too
const wide = "Café — ©2024 “q” 😀 a<b & c>d￿".repeat(20);
let hi = 0, sur = 0, sum2 = 0;
for (let i = 0; i < wide.length + 2; i++) {
  const c = wide.charCodeAt(i);
  if (c > 0xff) hi++;
  if (c >= 0xd800 && c <= 0xdfff) sur++;
  sum2 = (sum2 * 7 + (c | 0)) | 0;
}
console.log(wide.length, hi, sur, sum2, codes(wide));
