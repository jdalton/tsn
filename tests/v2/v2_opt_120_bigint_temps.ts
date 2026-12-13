// BigInt operations the checker types (TSN_V2_OPT=big, src/lir_big.rs): the BigInt operators called directly, and
// intermediate results in buffers of the C frame. A result that is its temporary operand itself must move to the heap
// (`t % m` with |t| < |m|, `t + 0n`, `t >> 0n`); typed-as-bigint code called with other values behaves as the generic
// operators do; generators / async functions keep their intermediates on the heap.
function mod(a: bigint, b: bigint): bigint { const r = a % b; return r >= 0n ? r : b + r; }
const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const F = {
  add: (a: bigint, b: bigint) => mod(a + b, P),
  sub: (a: bigint, b: bigint) => mod(a - b, P),
  mul: (a: bigint, b: bigint) => mod(a * b, P),
  neg: (a: bigint) => mod(-a, P),
};

// results that are the temporary itself: every element must keep its own value after the buffer is written again
const keep: bigint[] = [];
function small(a: bigint, b: bigint, m: bigint): bigint { return (a * b) % m; }          // |a * b| < |m|: the product itself
function plus0(a: bigint, b: bigint, z: bigint): bigint { return (a * b) + z; }           // z = 0n: the product itself
function zplus(a: bigint, b: bigint, z: bigint): bigint { return z + (a - b); }
function minus0(a: bigint, b: bigint, z: bigint): bigint { return (a + b) - z; }
function shr0(a: bigint, b: bigint, z: bigint): bigint { return (a * b) >> z; }
function shl0(a: bigint, b: bigint, z: bigint): bigint { return (a + b) << z; }
function both(a: bigint, b: bigint, c: bigint, d: bigint): bigint { return (a * b) % (c * d); }
function both2(a: bigint, b: bigint, c: bigint, d: bigint): bigint { return (a * b) + (c - d); }
function chain(a: bigint, b: bigint, c: bigint, m: bigint): bigint { return ((a * b + c) * a - b) % m; }
function twice(a: bigint, b: bigint, m: bigint): bigint { const t = a * b; return (t % m) + t; }
function bits(a: bigint, b: bigint, k: bigint): bigint { return ((a ^ b) & ((1n << k) - 1n)) | (a >> k); }
for (let i = 1n; i <= 40n; i++) {
  keep.push(small(i, i + 1n, 1n << 200n), plus0(i, 3n, 0n), zplus(i * 5n, i, 0n), minus0(i, i, 0n), shr0(i, 7n, 0n), shl0(i, 1n, 0n));
  keep.push(both(i, 2n, 1n << 70n, 3n), both(i << 70n, i, i, 3n), both2(i, i, i, i), both2(0n, i, i, 0n), chain(i, i + 2n, 5n, P), twice(i, i, 7n), bits(i * 1234567n, i << 40n, 13n));
}
console.log(keep.length, keep.join(","));
let sum = 0n;
for (const v of keep) sum = F.add(F.mul(sum, 31n), v);
console.log(sum);

// comparisons reading temporaries
function cmps(a: bigint, b: bigint, c: bigint): string {
  return [(a * b) < (c + b), (a - b) === 0n, a * b == c, (a + b) >= (b + a), (a * b) > c * c, (a - c) !== (b - c), a % b <= b % a, (a & b) != (a | b)].map((x) => (x ? "1" : "0")).join("");
}
console.log(cmps(3n, 4n, 12n), cmps(-3n, 4n, -12n), cmps(1n, 5n, 1n), cmps(1n << 100n, 1n << 100n, 1n << 200n), cmps(7n, 7n, 49n));

// the field: a longer computation against a checksum
let x = 3n, y = 5n, z = 7n;
for (let i = 0; i < 3000; i++) {
  const t = F.mul(x, y);
  x = F.add(F.mul(t, z), F.neg(x));
  y = F.sub(F.mul(y, y), F.add(t, t));
  z = F.add(z, F.mul(x, 3n));
}
console.log(x.toString(16), y.toString(16), z.toString(16));

// larger than a frame buffer (results over 16 words), and the edges of its size
function big3(a: bigint, b: bigint, m: bigint): bigint { return (a * b - a) % m; }
for (const bitsN of [500n, 511n, 512n, 513n, 544n, 1023n, 1024n, 1025n, 1088n, 2000n, 5000n]) {
  const a = (1n << bitsN) - 12345n, b = (1n << (bitsN - 3n)) + 99n;
  console.log(String(bitsN), big3(a, b, (1n << bitsN) + 7n).toString(36).slice(0, 24), big3(a, b, 1n << (3n * bitsN)) === a * b - a, small(a, b, 1n << (2n * bitsN + 5n)) === a * b);
}

// the types are hints: the same functions with other values (a call through `any`)
const anyMod: any = mod, anySmall: any = small, anyPlus0: any = plus0, anyCmps: any = cmps, anyBits: any = bits;
function err(f: () => unknown): string { try { return String(f()); } catch (e) { return (e as Error).name + ": " + (e as Error).message; } }
console.log(anyMod(17, 5), anyMod(-17, 5), anyMod(17.5, 5), anySmall(6, 7, 100), anySmall(2 ** 30, 2 ** 30, 1000), anyPlus0(3, 4, 0), anyPlus0("3", 4, "x"), anyPlus0(3, 4, "x"));
console.log(err(() => anyMod(17n, 5)), err(() => anySmall(6n, 7, 100n)), err(() => anySmall(6n, 7n, 100)), err(() => anyPlus0(3n, 4n, 0)), err(() => anyPlus0(3n, 4n, "s")));
console.log(anyCmps(3, 4, 12), anyCmps("3", "4", "12"), err(() => anyCmps(3n, 4, 12n)), err(() => anyCmps(1.5, 2n, 3)), err(() => anyBits(1234567, 99, 5)), err(() => anyBits(5n, 3, 1n)));
console.log(anySmall({ valueOf() { return 6n; } }, 7n, 100n), anySmall(6n, { valueOf() { return 7n; } }, 5n), anyPlus0(2n, 3n, { toString() { return "!"; } }), err(() => anyMod(1n, 0n)), err(() => small(5n, 6n, 0n)), err(() => both(1n, 2n, 0n, 5n)));

// objects whose valueOf gives a BigInt, in the generic operators
const vo: any = { valueOf() { return 6n; } }, vn: any = { valueOf() { return 6; } };
let vi: any = { valueOf() { return 41n; } }, vd: any = { valueOf() { return -41n; } };
vi++; vd--;
console.log(-vo, ~vo, vo * vo, vo - 1n, 100n / vo, vo % 4n, vo ** 2n, vo << 1n, vo & 3n, vo | 1n, vo ^ 7n, vo >> 1n, vi, vd, vo < 7n, 7n <= vo, vo == 6n, err(() => +vo), err(() => vo * vn), err(() => vn - vo), err(() => vo >>> vo));

// a call between the temporary and its reader (recursion uses the callee's own frame)
function rec(n: bigint, m: bigint): bigint { return n <= 1n ? 1n : (n * 3n + 1n) % (rec(n - 1n, m) + m); }
console.log(rec(30n, 1000n), rec(200n, 1n << 80n));

// an exception between them, and inside try / catch / finally
function tc(a: bigint, b: bigint, m: bigint): string {
  let out = "";
  try { out += (a * b) % m; } catch (e) { out += (e as Error).name; } finally { out += "|" + ((a + b) * (a - b)); }
  return out;
}
console.log(tc(5n, 6n, 7n), tc(5n, 6n, 0n), tc(1n << 90n, 1n << 90n, 1n << 300n));

// generators and async functions: intermediates across a suspension
function* gen(a: bigint, m: bigint): Generator<bigint, bigint, bigint> {
  let acc = 1n;
  for (let i = 0; i < 5; i++) acc = (acc * a + (yield acc)) % m;
  return (acc * acc) % (yield -acc);
}
const g = gen(123456789n, 1n << 100n);
const outs: string[] = [];
for (let r = g.next(), i = 1n; ; r = g.next(i * 1000003n), i++) { outs.push(String(r.value)); if (r.done) break; }
console.log(outs.join(" "));
async function asy(a: bigint, m: bigint): Promise<bigint> {
  let acc = a;
  for (let i = 0; i < 4; i++) acc = (acc * acc + (await Promise.resolve(BigInt(i)))) % m;
  return (acc * a) % (await Promise.resolve(m - 1n));
}
asy(987654321987654321n, (1n << 127n) - 1n).then((v) => console.log("async", v, keep[0], keep[keep.length - 1]));
