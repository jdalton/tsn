// tsn-env: TSN2_GC_OLD_MIN=1M TSN2_GC_NURSERY=64K
// Generator frames live in their generator object's block without the async-only words; async functions' and async
// generators' frames keep them in front (TsnAFrame2). Many short-lived generators (yield*, early return, throw), long-lived
// suspended ones, awaits across collections, async generators with queued requests and return() while awaiting.
function* leaf(n: number, tag: string): Generator<string, number, unknown> {
  let s = 0;
  for (let i = 0; i < n; i++) { s += i; yield tag + i; }
  return s;
}
function* mid(n: number): Generator<string, number, unknown> {
  let t = 0;
  for (let i = 0; i < n; i++) t += yield* leaf(i % 4, "m" + i + ":");
  return t;
}
let total = 0, chars = 0;
for (let r = 0; r < 4000; r++) {
  const g = mid(6);
  let x = g.next();
  while (!x.done) { chars += (x.value as string).length; x = g.next(); }
  total += x.value as number;
  const e = leaf(5, "e");
  e.next();
  e.return(7);
  try { const h = leaf(3, "t"); h.next(); h.throw(new Error("x")); } catch (err) { chars += 1; }
}
// suspended generators kept across collections (old frames holding young values)
const kept: Generator<string, number, unknown>[] = [];
for (let i = 0; i < 3000; i++) { const g = leaf(4, "k" + i + "-" + "z".repeat(i % 20)); g.next(); kept.push(g); }
for (let i = 0; i < 20000; i++) { const junk = { a: [i, i + 1], b: "j" + i }; chars += junk.b.length & 1; }
let ks = 0;
for (const g of kept) { for (let x = g.next(); !x.done; x = g.next()) ks += (x.value as string).length; }
console.log(total, chars, ks);

const tick = (v: number) => new Promise<number>((res) => setTimeout(() => res(v), 0));
async function work(i: number): Promise<string> {
  let acc = "";
  for (let k = 0; k < 3; k++) { const v = await (k === 1 ? tick(i + k) : Promise.resolve(i * k)); acc += v + ","; const pad = new Array(8).fill(i); acc += pad.length; }
  if (i % 97 === 0) throw new Error("w" + i);
  return acc;
}
async function* agen(n: number): AsyncGenerator<number, string, unknown> {
  try {
    for (let i = 0; i < n; i++) { await Promise.resolve(); yield i * i; }
  } finally { await tick(0); }
  return "end" + n;
}
(async () => {
  const ps: Promise<string>[] = [];
  for (let i = 0; i < 600; i++) ps.push(work(i).catch((e) => (e as Error).message));
  const out = await Promise.all(ps);
  let len = 0; for (const s of out) len += s.length;
  let sq = 0;
  for (let j = 0; j < 200; j++) { for await (const v of agen(j % 7)) sq += v; }
  // queued requests, then return() while it awaits in finally
  const a = agen(5);
  const reqs = [a.next(), a.next(), a.return("early"), a.next()];
  const rs = await Promise.all(reqs);
  console.log(len, sq, JSON.stringify(rs));
})();
