export {};
// Runtime slow paths with a cache or a short cut in front: results must not change.
// ToInt32 / ToUint32 of numbers past 2^31, 2^53, 2^63
const big: number[] = [2147483648, 4294967295, 4294967296.5, -2147483649, -4294967297.9, 2 ** 53 + 2, -(2 ** 53) - 2, 2 ** 62 + 1024, 9e18, -9e18, 2 ** 63, 2 ** 64 + 4096, -(2 ** 64) - 4096, 1e300, NaN, Infinity, -Infinity, -0, 0.9, -0.9];
console.log(big.map((x) => [x | 0, x >>> 0, x >> 3, x ^ 5].join(",")).join(" "));
// typeof of every type, kept and compared
const any: unknown[] = [1, "s", 10n, undefined, null, true, Symbol("q"), {}, [], (): void => {}, class {}, new Proxy(() => {}, {})];
const seen = new Map<string, number>();
for (const v of any) seen.set(typeof v, (seen.get(typeof v) ?? 0) + 1);
console.log([...seen].join(" "), typeof any[0] === typeof any[1], (typeof any[4]).length);
// s[i]: in range, out of range, not an index, through a union
function at(s: any, i: any): unknown {
  return s[i];
}
const strs: unknown[] = ["abc", "é€😀z", "x".repeat(5) + "y".repeat(40), ["p", "q"], ""];
for (const s of strs) console.log([0, 1, 3, -0, -1, 1.5, 44, 45, 4294967295, NaN, "1", "length"].map((i) => String(at(s, i))).join("|"));
(String.prototype as any)[7] = "seven";
(String.prototype as any)[4294967295] = "far";
console.log(at("abc", 7), at("abc", 4294967295), at("abc", "nope"));
delete (String.prototype as any)[7];
delete (String.prototype as any)[4294967295];
// objects of many keys: present and absent keys, keys that come and go, keys made at run time
function many(n: number, tag: string): any {
  const o: any = {};
  for (let i = 0; i < n; i++) o[tag + i] = i;
  return o;
}
let sum = 0;
const os = [many(7, "k"), many(40, "k"), many(40, "j"), many(8, "j")];
for (let r = 0; r < 50; r++)
  for (const o of os)
    for (let i = 0; i < 50; i += 7) {
      sum += o["k" + i] ?? -1;
      if ("j" + i in o) sum += o["j" + i] * 3;
      sum += o["never" + r + "_" + i] === undefined ? 1 : 1000;
    }
const g = many(30, "x");
delete g.x3;
g.x3 = "again";
g.y = 1;
console.log(sum, g.x3, g.y, g.z, Object.keys(g).length, Object.keys(g).slice(-2).join());
Object.defineProperty(g, "x5", { get: () => "got" });
Object.freeze(g);
try {
  g.x6 = 1;
} catch (e) {
  console.log((e as Error).message);
}
console.log(g.x5, g.x6);
// calendar arithmetic over the whole range of time values
const days = [-1e8, -1e8 + 1, -719469, -719468, -719163, -141428, -1, 0, 58, 59, 60, 10956, 11015, 11016, 11017, 47541, 2932896, 1e8];
console.log(days.map((d) => new Date(d * 86400000).toISOString()).join(" "));
let h = 0;
for (let d = -800000; d < 800000; d += 373) {
  const t = new Date(d * 86400000);
  h = (h * 31 + t.getUTCFullYear() * 372 + t.getUTCMonth() * 31 + t.getUTCDate()) % 1000003;
}
console.log(h);
// the collector's young ranges: long-lived and short-lived blocks of many sizes in between
const keep: string[][] = [];
let chk = 0;
for (let i = 0; i < 200000; i++) {
  const a = [String(i), String(i * 3)];
  if (i % 17 === 0) keep.push(a);
  if (keep.length > 900) keep.splice(0, 450);
  chk = (chk + a[0].length + (keep[i % keep.length]?.[1].length ?? 0)) % 100003;
}
console.log(chk, keep.length, keep[5].join());
