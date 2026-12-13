// Math.* / Number() results are numbers for the solve also when computed-key writes it cannot follow exist (the keys are
// pinned): loop variables fed by Math.floor / ceil / min / max stay unboxed. Values of every kind go in.
const bag: any = {};
function put(o: any, k: any, v: any): void { o[k] = v; }
for (const k of ["a", "b", "c"]) put(bag, k + "x", k.length);
function scan(text: string, n: number, t: any, d: any): number {
  let maxErrors = Math.floor(t * n);
  const last = n - 1;
  if (maxErrors > last) maxErrors = last;
  while (maxErrors < last && (maxErrors + 1) / n <= t) maxErrors += 1;
  let lowest = 0;
  let highest = text.length - 1;
  const reach = Math.floor(t * d) + 1;
  if (10 - reach > 0) lowest = Math.ceil(10 - reach);
  if (10 + reach < highest) highest = Math.floor(10 + reach);
  let errors = 0, best = -1;
  for (let s = highest; s >= lowest; s -= 1) {
    errors += text.charCodeAt(s) & 1;
    if (errors <= maxErrors) {
      const score = errors / n + Math.abs(10 - s) / Number(d);
      if (score <= t) { best = s; maxErrors = Math.min(maxErrors, Math.max(0, Math.round(score * n))); }
    }
  }
  return best * 1000 + maxErrors * 10 + lowest;
}
const text = "the quick brown fox jumps over the lazy dog ".repeat(3);
const ts: any[] = [0.6, "0.4", 1, null, undefined, true, { valueOf() { return 0.5; } }, NaN, 2 ** 40, -1, [0.3]];
const ds: any[] = [100, "50", 0, null, { valueOf() { return 7; } }, Infinity];
let out: number[] = [];
for (const t of ts) for (const d of ds) out.push(scan(text, 7, t, d));
console.log(out.join(","));
console.log(Math.max(), Math.min(), Math.max(1, "2" as any, 3), Math.hypot(3, 4), Math.sign(-0), Object.is(Math.round(-0.2), -0));
console.log(Number("12px"), Number(null), Number([5]), Number(true), String(12.50), Boolean(""), Math.PI > 3, Math.E < 3);
console.log(Object.keys(bag).join(), bag.ax + bag.bx);
