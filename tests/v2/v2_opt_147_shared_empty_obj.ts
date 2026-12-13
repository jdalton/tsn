// Shared immutable empty object literal `{}` for read-only default options (mir_emptyobj.rs / IPred::EmptyRo).
// Verifies both positive optimization cases (default options, destructuring, private method & async spread forwarding)
// and negative soundness cases (identity comparisons, mutation, freeze, Map/Set keys, closure capture, Object.prototype getter).

// --- 1. Positive cases (read-only, non-identity-observing) ---
function readOpts(val: number, opts: { strict?: boolean; mul?: number } = {}): number {
  if (!opts || typeof opts !== "object" || opts == null || opts === undefined) return -1;
  const mul = "mul" in opts && opts.mul !== undefined ? opts.mul : 2;
  return opts.strict ? val * mul + 1 : val * mul;
}

function destrOpts({ a = 3, b = 4 }: { a?: number; b?: number } = {}): number {
  return a * 10 + b;
}

class CacheLike {
  #bias = 5;
  get(k: number, opts: { allowStale?: boolean; delta?: number } = {}): number {
    return this.#get(k, opts);
  }
  #get(k: number, opts: { allowStale?: boolean; delta?: number }): number {
    const d = opts.delta ?? 0;
    return opts.allowStale ? k + d : k + d + this.#bias;
  }
  async enqueue(v: number, opts: { timeout?: number; tag?: string } = {}): Promise<number> {
    return this.#enqueue(v, opts);
  }
  async #enqueue(v: number, opts: { timeout?: number; tag?: string }): Promise<number> {
    const merged: { timeout?: number; tag?: string; id: number } = { timeout: 100, ...opts, id: v };
    await Promise.resolve();
    return (merged.timeout ?? 0) + merged.id + (merged.tag ? merged.tag.length : 0);
  }
}

let posSum = 0;
const cache = new CacheLike();
for (let i = 0; i < 200; i++) {
  posSum += readOpts(i);
  posSum += readOpts(i, { strict: true, mul: 3 });
  posSum += destrOpts();
  posSum += destrOpts({ a: 1 });
  posSum += cache.get(i);
  posSum += cache.get(i, { allowStale: true, delta: 2 });
}
console.log("pos:", posSum);

// --- 2. Negative / soundness cases (must allocate fresh objects!) ---
function retFresh(o: any = {}) { return o; }
console.log("retFresh_diff:", retFresh() !== retFresh());

function cmpTwo(a: any = {}, b: any = {}) { return a === b; }
console.log("cmpTwo:", cmpTwo());

function isTwo(a: any = {}, b: any = {}) { return Object.is(a, b); }
console.log("isTwo:", isTwo());

let prevObj: any = null;
function cmpPrev(o: any = {}) {
  const eq = o === prevObj;
  prevObj = o;
  return eq;
}
console.log("cmpPrev:", cmpPrev(), cmpPrev());

function mutOpt(o: any = {}) {
  const had = "x" in o;
  o.x = 42;
  return had + ":" + o.x;
}
console.log("mutOpt:", mutOpt(), mutOpt());

function assignOpt(o: any = {}) {
  const before = o.a;
  Object.assign(o, { a: 9 });
  return String(before) + ":" + o.a;
}
console.log("assignOpt:", assignOpt(), assignOpt());

function defPropOpt(o: any = {}) {
  const had = "k" in o;
  Object.defineProperty(o, "k", { value: 7, enumerable: true });
  return had + ":" + o.k;
}
console.log("defPropOpt:", defPropOpt(), defPropOpt());

function freezeOpt(o: any = {}) {
  const was = Object.isFrozen(o);
  Object.freeze(o);
  return was + ":" + Object.isFrozen(o);
}
console.log("freezeOpt:", freezeOpt(), freezeOpt());

const seenSet = new Set<object>();
function setKey(o: object = {}) { seenSet.add(o); }
setKey();
setKey();
console.log("setSize:", seenSet.size);

const seenMap = new Map<object, number>();
function mapKey(o: object = {}, v = 1) { seenMap.set(o, v); }
mapKey(undefined, 1);
mapKey(undefined, 2);
console.log("mapSize:", seenMap.size);

function capClosure(o: any = {}) { return () => o; }
const c1 = capClosure();
const c2 = capClosure();
console.log("capDiff:", c1() !== c2());

// Object.prototype getter observing `this` identity (objproto_acc_keys must block EmptyRo for reads of `obsThis`)
const getterSeen = new Set<object>();
Object.defineProperty(Object.prototype, "obsThis", {
  get() {
    getterSeen.add(this);
    return 11;
  },
  configurable: true,
});
function readGetterKey(o: any = {}) { return o.obsThis; }
const g1 = readGetterKey();
const g2 = readGetterKey();
delete (Object.prototype as any).obsThis;
console.log("getter:", g1, g2, getterSeen.size);

// Async forwarding with spread source
Promise.all([
  cache.enqueue(5),
  cache.enqueue(7, { timeout: 20, tag: "hi" }),
]).then(([r1, r2]) => {
  console.log("async:", r1, r2);
});
