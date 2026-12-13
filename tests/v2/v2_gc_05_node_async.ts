export {};
// The async runtime under collection: suspended frames holding young values, promise chains, the microtask queue,
// nextTick, timers with arguments, async generators — with enough garbage in between to collect many times.
function junk(n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) { const o = { a: i, b: [i, i + 1], c: "x" + i }; s += o.b[1] - o.a; }
  return s;
}
async function leaf(i: number): Promise<{ v: number; tag: string }> {
  const local = { v: i * 2, tag: "t" + i };   // lives in the suspended frame across the await
  await null;
  junk(200);
  return local;
}
async function chain(n: number): Promise<number> {
  let acc = 0;
  const kept: { v: number; tag: string }[] = [];
  for (let i = 0; i < n; i++) {
    const r = await leaf(i);
    kept.push(r);
    acc += r.v;
  }
  return acc + kept.length + kept[n - 1].tag.length;
}
function* gen(n: number) {
  for (let i = 0; i < n; i++) { const box = { i, s: "g" + i }; junk(50); yield box; }
}
async function* agen(n: number) {
  for (let i = 0; i < n; i++) { await new Promise<void>((r) => setTimeout(r, 0)); yield { i, s: "a" + i }; }
}
async function main() {
  console.log("chain", await chain(300));
  let gs = 0;
  for (const b of gen(500)) gs += b.i + b.s.length;
  console.log("gen", gs);
  let as = "";
  const it = agen(20);
  for (let r = await it.next(); !r.done; r = await it.next()) as += r.value.s;
  console.log("agen", as);
  const all = await Promise.all(Array.from({ length: 200 }, (_, i) => leaf(i).then((r) => r.v)));
  console.log("all", all.reduce((a, b) => a + b, 0));
  const settled = await Promise.allSettled([leaf(1), Promise.reject(new Error("no " + junk(10))), leaf(2)]);
  console.log("settled", settled.map((s) => s.status).join(","));
  const order: string[] = [];
  await new Promise<void>((done) => {
    setTimeout((a: { s: string }, b: string) => { junk(500); order.push(a.s + b); done(); }, 1, { s: "timer" }, "!" + junk(5));
    process.nextTick((o: { s: string }) => { junk(500); order.push(o.s); }, { s: "tick" });
    queueMicrotask(() => { junk(500); order.push("micro"); });
    setImmediate((o: { s: string }) => { junk(500); order.push(o.s); }, { s: "immediate" });
  });
  console.log("order", order.join(" "));
  try { await (async () => { junk(300); throw new Error("boom"); })(); } catch (e) { console.log("caught", (e as Error).message); }
}
main().then(() => console.log("done"));
