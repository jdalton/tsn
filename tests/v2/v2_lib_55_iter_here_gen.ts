// Iteration records in the C frame (src/lir_iter.rs IterHere): over user iterables (Symbol.iterator, generators) too,
// and in generator / async bodies when no suspension keeps the record (destructuring, a loop without yield / await)
function* nums(n: number) { try { for (let i = 0; i < n; i++) yield i; } finally { log.push("close" + n); } }
const log: string[] = [];
class Bag { items = [3, 1, 2]; *[Symbol.iterator]() { yield* this.items; } }
const manual: Iterable<number> = { [Symbol.iterator]() { let i = 0; return { next: () => (i < 3 ? { value: i++ * 10, done: false } : { value: 0, done: true }), return() { log.push("mret"); return { value: 0, done: true }; } }; } };
function plain() {
  let s = 0;
  for (const x of nums(5)) s += x;
  for (const x of nums(10)) { if (x === 3) break; s += x; }
  for (const x of new Bag()) s += x * 100;
  for (const x of manual) { if (x === 10) break; s += x; }
  const [a, b, ...rest] = nums(6);
  const [p, q] = manual;
  return [s, a, b, rest, p, q];
}
function* walk(entries: [string, number, number[]][]): Generator<string> {
  for (const e of entries) {
    const [k, v, sub] = e;               // a record no yield keeps
    let t = 0;
    for (const x of sub) t += x;         // a loop without a yield
    for (const y of nums(2)) t += y;     // a generator in a loop without a yield
    yield k + ":" + (v + t);
    for (const z of nums(2)) yield k + z; // kept across the yield: the heap record
  }
}
async function am(xs: Iterable<number>) {
  let t = 0;
  for (const x of xs) t += x;
  await null;
  const [f, g] = nums(3);
  for (const x of xs) { await null; t += x; }
  return t + f + g;
}
function thrower() {
  try { for (const x of nums(4)) { if (x === 2) throw new Error("boom" + x); } } catch (e: any) { log.push(e.message); }
}
for (let r = 0; r < 200; r++) {
  const out = plain();
  const w = [...walk([["a", 1, [1, 2]], ["b", 2, [3]]])];
  thrower();
  if (r === 0) console.log(JSON.stringify(out), w.join(" "), log.join(","));
  const junk = [r, { r }, "s" + r];
  void junk;
}
am([1, 2, 3]).then((t) => console.log("am", t, log.length));
