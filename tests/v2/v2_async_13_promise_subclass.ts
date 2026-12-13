export {};
// Promise subclasses: [[Construct]] with newTarget (the instance gets the subclass prototype), then / catch / finally
// through SpeciesConstructor (NewPromiseCapability(C) calls the subclass constructor), Promise.resolve / reject on a
// subclass, Symbol.species overrides, awaiting a subclass instance, and the TypeErrors of a bad capability.
const log: string[] = [];
class P<T> extends Promise<T> {
  static made = 0;
  constructor(ex: (res: (v: T | PromiseLike<T>) => void, rej: (e?: unknown) => void) => void) {
    super(ex);
    P.made++;
  }
  m(): string { return "m of P"; }
}

const p = new P<number>((r) => r(1));
console.log(p instanceof P, p instanceof Promise, p.m(), Object.getPrototypeOf(p) === P.prototype, P.made);
const q = p.then((x) => x + 1);
console.log(q instanceof P, P.made, (q as P<number>).m());
const c = p.catch(() => 0);
console.log(c instanceof P, P.made);
const f = p.finally(() => log.push("finally ran"));
console.log(f instanceof P);

const r1 = P.resolve(5);
console.log(r1 instanceof P, P.resolve(r1) === r1, Promise.resolve(r1) === r1, P.resolve(p) === p);
const r2 = P.reject(new Error("no"));
console.log(r2 instanceof P);
r2.catch((e: Error) => log.push("caught " + e.message));

// Symbol.species back to Promise: then returns a plain Promise
class Q<T> extends Promise<T> {
  static get [Symbol.species]() { return Promise; }
}
const qp = new Q<number>((r) => r(2));
const qt = qp.then((x) => x * 10);
console.log(qp instanceof Q, qt instanceof Q, qt instanceof Promise);

// a subclass whose constructor does not call the executor: then throws
class Bad<T> extends Promise<T> {
  constructor(ex: (res: (v: T) => void, rej: (e?: unknown) => void) => void) {
    super((res, rej) => { ex(res, rej); });
  }
  static get [Symbol.species](): any { return Lazy; }
}
class Lazy {
  constructor(_ex: unknown) {}
}
try {
  new Bad<number>((r) => r(1)).then((x) => x);
} catch (e) {
  console.log((e as Error).constructor.name, (e as Error).message);
}

async function main() {
  const v = await new P<string>((r) => setTimeout(() => r("later"), 1));
  console.log("awaited", v);
  console.log("chain", await p.then((x) => x * 3).then((x) => x + 1));
  console.log("q", await q, "c", await c, "r1", await r1);
  await f;
  console.log("qt", await qt);
  try { await r2; } catch (e) { console.log("r2", (e as Error).message); }
  // ordering of a subclass's then against plain promises
  const order: string[] = [];
  const a = new P<number>((r) => r(1)).then(() => order.push("sub 1")).then(() => order.push("sub 2"));
  const b = Promise.resolve().then(() => order.push("plain 1")).then(() => order.push("plain 2"));
  await Promise.all([a, b]);
  console.log(order.join(", "));
  console.log(log.join("; "), P.made > 5);
}
main();
