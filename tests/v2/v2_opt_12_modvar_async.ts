export {};
// A module variable of one kind (an int) used by plain functions (unboxed) and by async / generator bodies (generic code):
// it has one representation in the whole program (src/predict.rs gen_mods; LIR verifier link check).
let count = 0;
let total = 0.5;
let flag = false;
const opening = 12000;
let fees = 0;
function fee(n: number): number { const f = n > 500 ? 15 : 5; fees += f; return f; }
async function ledger(xs: number[]): Promise<number> {
  let b = opening;
  console.log("opening", opening, fees);
  for (const x of xs) { await Promise.resolve(); b += x - fee(x); }
  console.log("closing", b, b - opening, fees, opening + 100 - fees);
  return b;
}
function bump(n: number): number { count += n; total += n / 2; flag = !flag; return count; }
async function tick(n: number): Promise<number> {
  await Promise.resolve();
  count += n;
  total *= 2;
  return count + (flag ? 1 : 0);
}
function* gen(k: number) {
  for (let i = 0; i < k; i++) { count++; yield count; }
}
bump(3);
for (const x of gen(3)) bump(x);
tick(5).then((v) => {
  console.log("tick", v, count, total, flag);
  console.log("bump", bump(1), count, total, flag);
});
console.log("sync", count, total, flag);
ledger([1200, -300, 800]).then((b) => console.log("ledger", b, fees));
