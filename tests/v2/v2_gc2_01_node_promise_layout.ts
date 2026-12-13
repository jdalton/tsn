export {};
// the microtask ring, promise state inside the object, frames as their own await reactions, the thenable job's short cut
const log: string[] = [];
const L = (s: string) => { log.push(s); };
const tick = (n: number) => { let p = Promise.resolve(); for (let i = 1; i <= n; i++) p = p.then(() => L("t" + i)); return p; };

// the order of a promise resolved with a promise against a chain of ticks (two extra ticks)
async function order() {
  const t = tick(8);
  new Promise<string>((r) => r(Promise.resolve("inner"))).then((v) => L("new " + v));
  (async () => Promise.resolve("ret"))().then((v) => L("async " + v));
  Promise.reject(new Error("no")).then(undefined, (e) => Promise.resolve(e.message)).then((v) => L("rej " + v));
  (async () => { L("await " + (await (async () => 1)())); })();
  await t;
}
// own `then`, own `constructor`, a subclass, then() replaced on Promise.prototype
async function odd() {
  const a: any = Promise.resolve(1); a.then = (f: any) => { L("own then"); f(5); };
  L("a " + (await new Promise((r) => r(a))));
  const b: any = Promise.resolve(2); b.extra = 1; b.more = 2; b.constructor = Object;
  L("b " + (await b) + " " + Object.keys(b).join());
  class P2<T> extends Promise<T> { tag = "p2"; }
  const c: any = P2.resolve(3), d: any = c.then((x: number) => x + 1);
  L("c " + (c instanceof P2) + " " + d.tag + " " + (await d) + " " + (await new Promise((r) => r(c))));
  const old = Promise.prototype.then;
  let n = 0;
  (Promise.prototype as any).then = function (x: any, y: any) { n++; return old.call(this, x, y); };
  L("d " + (await new Promise((r) => r(Promise.resolve(7)))));
  Promise.prototype.then = old;
  L("calls " + n);
}
// resolving functions: the first call wins, also when it was a pending thenable; several reactions in order; unhandled later handled
async function once() {
  let res: any, rej: any;
  const p = new Promise((a, b) => { res = a; rej = b; });
  let inner: any; res(new Promise((a) => { inner = a; })); rej(new Error("late")); res(9);
  for (let i = 0; i < 4; i++) p.then((v) => L("r" + i + " " + v));
  inner("x");
  await p;
  const r = await Promise.race([new Promise((a) => a({ then(f: any) { setTimeout(() => f("slow"), 5); } })), Promise.resolve("fast")]);
  L("race " + r);
  L("all " + (await Promise.all([1, Promise.resolve(2), { then(f: any) { f(3); } }])).join());
  L("settled " + (await Promise.allSettled([Promise.reject(1), 2])).map((x) => x.status).join());
  L("any " + (await Promise.any([Promise.reject(1), 2])));
}
// many jobs at once (the ring grows and wraps) and many alive across collections
async function many(n: number) {
  let sum = 0;
  const ps: Promise<number>[] = [];
  for (let i = 0; i < n; i++) ps.push((async () => { const o = { v: i, s: "k" + i }; await null; const q = [o]; await Promise.resolve(q); return o.s.length + q[0].v; })());
  for (const v of await Promise.all(ps)) sum += v;
  let k = 0;
  await new Promise<void>((done) => { const step = () => { if (++k === n) done(); else { queueMicrotask(step); if (k % 7 === 0) queueMicrotask(() => { sum += [k].length; }); } }; step(); });
  return sum;
}
async function* gen(n: number) { for (let i = 0; i < n; i++) { const o = { i }; await null; yield o.i; } }
async function gens() {
  let s = 0; for await (const x of gen(50)) s += x;
  const g = gen(3); const rs = await Promise.all([g.next(), g.next(), g.next(), g.next(), g.return(9 as any)]);
  L("gen " + s + " " + rs.map((r) => r.value + ":" + r.done).join(" "));
}
await order(); await odd(); await once(); await gens();
for (let i = 0; i < 3; i++) process.nextTick((x: number) => L("tick" + x), i);
await null;
await new Promise<void>((r) => setTimeout(r, 1));
console.log(log.join("\n"));
console.log(await many(300));
try { await Promise.reject(new TypeError("last")); } catch (e) { console.log((e as Error).message); }
const self: any = new Promise((r) => setTimeout(() => r(self), 0));
await self.catch((e: Error) => console.log(e.message));
