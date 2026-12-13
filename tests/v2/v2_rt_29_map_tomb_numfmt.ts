// Map / Set: deleted entries leave a tombstone in the index that later insertions take (churn of a bounded key range),
// with string, NaN, -0 and object keys, and iteration across deletes; and numbers with a few decimals to strings.
let seed = 99;
const rnd = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed; };
const m = new Map<unknown, number>();
const ref: unknown[] = [];
const objs = [{}, {}, {}, [], () => 1];
const keyOf = (r: number): unknown => {
  switch (r % 6) {
    case 0: return r % 300;
    case 1: return "k" + (r % 200);
    case 2: return (r % 7) - 3.5;
    case 3: return r % 11 === 0 ? NaN : r % 11 === 1 ? -0 : 0;
    case 4: return objs[r % objs.length];
    default: return -(r % 50);
  }
};
let sum = 0;
for (let i = 0; i < 60000; i++) {
  const r = rnd();
  const k = keyOf(r >>> 3);
  const op = r % 5;
  if (op < 2) { m.set(k, i); }
  else if (op < 4) { const v = m.get(k); if (v !== undefined) sum = (sum + v) % 1000003; }
  else { if (m.delete(k)) sum = (sum + 1) % 1000003; }
  if (i % 9973 === 0) {
    let n = 0;
    for (const [kk] of m) { n++; if (n % 3 === 0) m.delete(kk); }
    ref.push(m.size, n);
  }
}
console.log(m.size, sum, ref.join(","), m.has(NaN), m.has(-0), m.get(0) === m.get(-0));
const s = new Set<number>();
for (let i = 0; i < 5000; i++) { s.add(i % 700); if (i % 3 === 0) s.delete((i * 7) % 700); }
let t = 0; for (const x of s) t += x;
console.log(s.size, t);
const nums = [12.25, 0.5, 3.14, 0.1, 0.2, 0.1 + 0.2, 1e-6, 1.5e-6, 1e-7, 123456.789, 999999999.5, 1e9 + 0.5, -2.75, 0.000123,
  1 / 3, 2 / 3, 100.01, 5e-5, 0.3, 4.35, 1.005, 8.675, 1234.5678, 0.123456, 0.1234567, 99.99, -0.001];
console.log(nums.map(String).join(" "));
let acc = "";
for (let i = 0; i < 400; i++) acc += (i % 97) / 4 + "," + i / 100 + "," + i / 8 + ";";
console.log(acc.length, acc.slice(0, 120), acc.slice(-60));
// indexing a substring node (str.slice(a, b)[i]) of a one-byte and of a two-byte string, and of a rope
const one = "abcdefghij".repeat(300) + "xyz", two = "αβγδε".repeat(300) + "ω", rope = one + two;
const parts: unknown[] = [];
for (const [s, a, b] of [[one, 5, 2900], [two, 7, 1400], [rope, 2990, 3100]] as [string, number, number][]) {
  const sl = s.slice(a, b);
  let h = 0;
  for (let i = 0; i < sl.length; i++) h = (h * 31 + sl[i].charCodeAt(0)) | 0;
  parts.push(sl.length, h, sl[0], sl[sl.length - 1], sl[sl.length], sl[-1], (sl as any)[1.5]);
}
console.log(parts.join("|"));
