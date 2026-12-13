export {};
// Math.imul / clz32 / trunc / sign at sites of unknown receiver, `>>>` and ToUint32 of every kind of number
const M: any = Math;
const nums: any[] = [0, -0, 1, -1, 1.5, -1.5, 2 ** 31, 2 ** 32 + 7, -(2 ** 31) - 1, 2 ** 53, 2 ** 63, -(2 ** 64) - 4096, 1e21, NaN, Infinity, -Infinity,
  0xdeadbeef, 0x9e3779b9, 4294967295, 4294967296, -4294967297];
for (const a of nums) {
  const r: any[] = [M.trunc(a), M.sign(a), M.clz32(a), a >>> 0, a >>> 3, (a as number) >>> 33, -1 >>> a, a | 0, a >> 1];
  console.log(String(a), r.map((x) => Object.is(x, -0) ? "-0" : String(x)).join(" "));
  console.log([3, -7, 0x7fffffff, 2 ** 32 + 1, NaN].map((b) => M.imul(a, b)).join(" "));
}
let h = 0x811c9dc5;
const text = "the quick brown fox jumps over the lazy dog".repeat(50);
for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = M.imul(h, 16777619) >>> 0; }
console.log(h, M.imul("3", "5"), M.imul(3), M.clz32("8"), M.trunc("-4.7"), M.sign("-3"), M.sign(), M.trunc({ valueOf: () => 2.5 }));
const any1: any = "12", any2: any = { valueOf() { return 2; } }, big: any = 5n;
console.log(any1 >>> any2, any2 >>> 1, ((): string => { try { return String(big >>> big); } catch (e: any) { return e.name + ": " + e.message; } })(),
  ((): string => { try { return String(big >>> 1); } catch (e: any) { return e.name + ": " + e.message; } })());
const oi = Math.imul;
(Math as any).imul = (a: number, b: number) => a + b;
console.log(M.imul(6, 7));
Math.imul = oi;
console.log(M.imul(6, 7));
