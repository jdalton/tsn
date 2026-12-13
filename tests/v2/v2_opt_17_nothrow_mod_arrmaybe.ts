export {};
// Round 3 (w166): the predictions' throws summary (no pending check after direct calls of functions proven not to throw),
// `%` on doubles (integer fast path: signs, -0, NaN, Infinity, 2^53), element access on "array or undefined" receivers
// (captured variables read through their cells) and double keys.

// (1) throws summary: a numeric recursive function, and a direct callee that does throw
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
console.log("fib", fib(20));
function check(x: number): number {
  if (x > 3) throw new RangeError("too big: " + x);
  return x * 2;
}
function sumChecked(n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) s += check(i);
  return s;
}
try {
  console.log(sumChecked(3));
  console.log(sumChecked(10));
} catch (e) {
  console.log("caught", (e as Error).name, (e as Error).message);
}

// (2) `%`
function mod(a: number, b: number): number { return a % b; }
const pairs: [number, number][] = [[7, 3], [-7, 3], [7, -3], [-6, 3], [6, 3], [-0, 5], [5.5, 2], [-5.5, 2], [5, 0], [NaN, 2], [Infinity, 2], [2, Infinity], [9007199254740993, 3], [9007199254740991, 7], [1e300, 7], [123456789, 1000]];
for (const [a, b] of pairs) {
  const r = mod(a, b);
  console.log(a, "%", b, "=", r, Object.is(r, -0) ? "(-0)" : "");
}
let acc = 0;
for (let i = 0; i < 100; i++) acc += (i * 7919) % 13;
console.log("acc", acc);

// (3) receivers that are an array or undefined (a captured `let` read through its cell), double keys
let later: number[] | undefined;
const read = (i: number) => (later as number[])[i];
const write = (i: number, v: number) => { (later as number[])[i] = v; };
try {
  read(0);
} catch (e) {
  console.log("read before init:", (e as Error).name, (e as Error).message);
}
try {
  write(0, 1);
} catch (e) {
  console.log("write before init:", (e as Error).name, (e as Error).message);
}
later = [10, 20, 30];
const keys = [0, 1, 2, 3, 1.5, -1, NaN, 4294967295, 2 / 2];
for (const k of keys) console.log("read", k, read(k));
write(1.5, 99);
write(-1, 98);
write(4, 50);
write(1, 21);
console.log("later", later.length, later.join(","), (later as any)[1.5], (later as any)[-1]);
const sums: number[] = [];
for (let d = 0; d < 4; d++) sums.push(0);
const depts = [0, 1, 2, 3, 1, 2, 2];
depts.forEach((d) => { sums[d % 4] = sums[d % 4] + d * 1.5; });
console.log("sums", sums.join(","));
// `%` of proven doubles (F64 operands: the fast path)
const outs: string[] = [];
for (let x = -7.5; x <= 7.5; x += 0.5) {
  const r1 = x % 3;
  const r2 = x % -2.5;
  outs.push(r1 + (Object.is(r1, -0) ? "(-0)" : "") + "/" + r2 + (Object.is(r2, -0) ? "(-0)" : ""));
}
console.log(outs.join(" "));
let big = 9007199254740000;
for (let i = 0; i < 3; i++) { big = big * 2 + 1; console.log("big", big, big % 7, big % 1e10); }
let z = 0;
for (let i = 0; i < 5; i++) z = z - 1;
console.log("neg", z % 5, Object.is(z % 5, -0), (z + 5) % 0, z % Infinity);
