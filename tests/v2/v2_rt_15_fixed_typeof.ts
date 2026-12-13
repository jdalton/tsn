export {};
// toFixed, typeof tests, iteration records in the frame
const xs = [0, -0, 1, -1, 0.5, 1.5, 2.5, -0.5, 1.005, 1.45, 10.235, 123.456, 0.000001, 1e-7, -1e-7, 1e-10, 999.995, 0.05, 0.95, 9.995, 1e15 + 0.3, 2 ** 53, 2 ** 62, 2 ** 63, 1e20, 123456789012345680000, 1e21, 1e-20, 5e-324, 1.7976931348623157e308, NaN, Infinity, -Infinity, 0.1 + 0.2, 4.35, 8.345, -8.345, 1 / 3, 99.99999999];
for (const x of xs) {
  let s = "";
  for (const d of [0, 1, 2, 3, 7, 15, 18, 19, 20]) s += x.toFixed(d) + " ";
  console.log(s);
}
let h = 0, seed = 7;
for (let i = 0; i < 150; i++) {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  const t = (seed / 65536 - 12000).toFixed(i % 12);
  for (let j = 0; j < t.length; j++) h = (Math.imul(h, 31) + t.charCodeAt(j)) | 0;
}
console.log(h, (1.25).toFixed(1), (-1.5).toFixed(0), (2.345).toFixed());
try { (1).toFixed(101); } catch (e) { console.log((e as Error).message); }

function what(v: any): string {
  let s = "";
  if (typeof v === "number") s += "n";
  if (typeof v === "string") s += "s";
  if ("boolean" === typeof v) s += "b";
  if (typeof v == "undefined") s += "u";
  if (typeof v !== "object") s += "-";
  if (typeof v === "function") s += "f";
  if (typeof v === "symbol") s += "y";
  if (typeof v === "bigint") s += "i";
  if (typeof v === ("nonsense" as any)) s += "?";
  switch (typeof v) { case "object": s += "O"; break; case "function": s += "F"; break; default: s += "D"; }
  const t = typeof v;
  return s + (t === "string" ? t : t.length);
}
const vals: any[] = [1, NaN, "", "x", true, false, undefined, null, {}, [], what, class {}, Symbol("q"), 10n, new Proxy(what, {}), new Proxy({}, {}), /r/, new Map(), Math, Math.max, (() => 1).bind(null)];
console.log(vals.map(what).join(" "));
console.log(typeof (globalThis as any).notThere === "undefined", typeof vals[10] === typeof vals[11]);

// records: nested over the same array, recursion, early exits, closures, many loops in one function
const same = [1, 2, 3];
function nest(): string { let s = ""; for (const a of same) for (const b of same) { if (b === 2) continue; s += a * b + " "; } return s; }
function rec(n: number): number { let t = 0; for (const x of same) t += n > 0 ? rec(n - 1) + x : x; return t; }
function first(p: (x: number) => boolean): number { for (const x of same) if (p(x)) return x; return -1; }
function grow(): string { const a = [1]; let s = ""; for (const x of a) { s += x; if (a.length < 6) a.push(x + 1); } return s; }
function thrower(): string { try { for (const x of same) { if (x === 2) throw new Error("at " + x); } } catch (e) { return (e as Error).message; } return "no"; }
function many(): string {
  let s = "";
  for (const a of same) s += a;
  for (const a of "ab") s += a;
  for (const a of new Set([7, 8])) s += a;
  for (const [k, v] of new Map([["k", 1], ["l", 2]])) s += k + v;
  for (const k in { p: 1, q: 2 }) s += k;
  for (const k in same) s += k;
  const [x, y = 5, ...z] = [1, undefined, 3, 4] as any[];
  let [m, n] = "xy";
  [m, n] = [n, m];
  for (const a of same.entries()) s += a;
  for (const a of (function* () { yield 1; yield 2; })()) s += a;
  return s + x + y + z + m + n;
}
function fns(): string { const f: (() => number)[] = []; for (const x of same) f.push(() => x); return f.map((g) => g()).join(); }
function labels(): string { let s = ""; outer: for (const a of same) for (const b of same) { if (b > a) continue outer; if (a === 3) break outer; s += a + "" + b + " "; } return s; }
console.log(nest(), rec(3), first((x) => x > 1), first((x) => x > 5), grow(), thrower(), many(), fns(), labels());
async function later(): Promise<string> { let s = ""; for (const x of same) { await null; s += x; const [a, b] = [x, await Promise.resolve(x + 1)]; s += a + b; } return s; }
function* gen(): Generator<number> { for (const x of same) { const [a] = [yield x]; if (a) yield a; } }
void later().then((s) => console.log(s, [...gen()].join()));
try { const [q] = null as any; console.log(q); } catch (e) { console.log(e instanceof TypeError); }
