// ES2025 Iterator & Iterator.prototype helpers: map, filter, take, drop, flatMap,
// reduce, toArray, forEach, some, every, find, Iterator.from, early-close .return(), GC stress.
export {};

const Iter: any = (globalThis as any).Iterator;

// 1. Global Iterator & Iterator.prototype shape / descriptors / lengths
console.log("ctor:", typeof Iter, Iter.name, Iter.length, Iter.from.length);
const ip = Iter.prototype;
console.log("proto tag:", Object.prototype.toString.call(ip));
console.log(
  "lengths:",
  ip.map.length,
  ip.filter.length,
  ip.take.length,
  ip.drop.length,
  ip.flatMap.length,
  ip.reduce.length,
  ip.toArray.length,
  ip.forEach.length,
  ip.some.length,
  ip.every.length,
  ip.find.length,
);

// Iterator() / new Iterator() throw TypeError; subclass works
let errCall = "";
try { Iter(); } catch (e: any) { errCall = e.name; }
let errNew = "";
try { new Iter(); } catch (e: any) { errNew = e.name; }
console.log("ctor errs:", errCall, errNew);

class CounterIter extends (Iter as any) {
  n = 0;
  next() {
    this.n++;
    return { value: this.n * 10, done: false };
  }
}
const ci = new CounterIter();
console.log("subclass:", ci instanceof Iter, ci.take(3).toArray().join(","));

// 2. Set.prototype.values() — exact OpenCode aisdk-native.ts Object.fromEntries(new Set(...).values().map(...)) pattern
const base: Record<string, number> = { a: 1, b: 2 };
const overlay: Record<string, number> = { b: 20, c: 30 };
const merged = Object.fromEntries(
  (new Set([...Object.keys(base), ...Object.keys(overlay)]).values() as any).map(
    (k: string): [string, number] => [k, overlay[k] !== undefined ? overlay[k] : base[k]],
  ),
);
console.log("merged:", JSON.stringify(merged));

// 3. Chained Set / Map / Array / String / Generator helpers with (value, counter) args
const setPipe = (new Set([1, 2, 3, 4, 5, 6]).values() as any)
  .filter((v: number, i: number) => v % 2 === 0 && i >= 1)
  .map((v: number, i: number) => `${i}:${v * 10}`)
  .drop(1)
  .take(2)
  .toArray();
console.log("setPipe:", setPipe.join(","));

const mapPipe = (new Map([["x", 1], ["y", 2], ["z", 3]]).entries() as any)
  .map(([k, v]: [string, number], i: number) => `${i}=${k}:${v}`)
  .toArray();
console.log("mapPipe:", mapPipe.join(","));

const arrPipe = ([10, 20, 30, 40].values() as any)
  .flatMap((x: number, i: number) => [x + i, x + i + 1])
  .drop(1)
  .take(5)
  .toArray();
console.log("arrPipe:", arrPipe.join(","));

const strPipe = (("ab😀c")[Symbol.iterator]() as any)
  .map((ch: string, i: number) => `${i}:${ch}`)
  .toArray();
console.log("strPipe:", strPipe.join(","));

function* fib() {
  let a = 0, b = 1;
  while (true) {
    yield a;
    const t = a + b;
    a = b;
    b = t;
  }
}
console.log("gen fib:", (fib() as any).drop(2).take(6).toArray().join(","));

// 4. Consuming helpers: forEach, some, every, find, reduce
const feLog: string[] = [];
([10, 20, 30].values() as any).forEach((v: number, i: number) => feLog.push(`${i}:${v}`));
console.log("forEach:", feLog.join(","));

console.log(
  "some/every/find:",
  ([1, 2, 3, 4].values() as any).some((x: number) => x > 2),
  ([1, 2, 3].values() as any).some((x: number) => x > 5),
  ([2, 4, 6].values() as any).every((x: number) => x % 2 === 0),
  ([2, 3, 6].values() as any).every((x: number) => x % 2 === 0),
  ([5, 12, 8, 130].values() as any).find((x: number) => x > 10),
  ([5, 8].values() as any).find((x: number) => x > 10),
);

console.log(
  "reduce:",
  ([10, 20, 30].values() as any).reduce((a: number, b: number, i: number) => a + b * i),
  ([10, 20, 30].values() as any).reduce((a: number, b: number, i: number) => a + b * i, 0),
);
let emptyRed = "";
try { ([].values() as any).reduce((a: number, b: number) => a + b); } catch (e: any) { emptyRed = e.name; }
console.log("emptyReduce:", emptyRed);

// 5. Iterator.from: identity on Iterator, wrap on plain iterator, iterable, string
const sv = new Set([7, 8]).values();
console.log("from identity:", Iter.from(sv) === sv);
console.log("from string:", Iter.from("hi").toArray().join(","));
console.log("from array:", Iter.from([9, 10]).map((x: number) => x + 1).toArray().join(","));
let plainN = 0;
const wrapped = Iter.from({
  next() {
    return plainN < 3 ? { value: ++plainN, done: false } : { value: undefined, done: true };
  },
});
console.log("from plain:", wrapped instanceof Iter, wrapped.map((x: number) => x * 2).toArray().join(","));

// 6. Early close .return() semantics (take, some, every, find, flatMap inner+outer, invalid args, callback throw)
const closed: string[] = [];
function makeTracked(tag: string, max = 10) {
  let i = 0;
  return {
    next() {
      return i < max ? { value: ++i, done: false } : { value: undefined, done: true };
    },
    return() {
      closed.push(tag);
      return { value: undefined, done: true };
    },
  };
}

// take(0) closes immediately on first next() without stepping underlying
let t0Steps = 0;
const t0 = Iter.from({
  next() { t0Steps++; return { value: 1, done: false }; },
  return() { closed.push("take0"); return { value: undefined, done: true }; },
}).take(0);
console.log("take0:", JSON.stringify(t0.next()), "steps:", t0Steps);

// take(2) closes on 3rd next()
console.log("take2:", Iter.from(makeTracked("take2")).take(2).toArray().join(","));
// some / every / find early stop close underlying
Iter.from(makeTracked("some")).some((x: number) => x === 2);
Iter.from(makeTracked("every")).every((x: number) => x < 2);
Iter.from(makeTracked("find")).find((x: number) => x === 3);

// helper.return() before start closes underlying
const beforeStart = Iter.from(makeTracked("beforeStart")).map((x: number) => x);
beforeStart.return();
console.log("after return:", JSON.stringify(beforeStart.next()));

// flatMap: .return() closes BOTH active inner and outer
const fm = Iter.from(makeTracked("fmOuter")).flatMap((x: number) => Iter.from(makeTracked(`fmInner${x}`, 5)));
console.log("fm step1:", JSON.stringify(fm.next()));
console.log("fm return:", JSON.stringify(fm.return()));

// invalid arguments close underlying per ES2025 IfAbruptCloseIterator
const argErrs: string[] = [];
for (const [m, arg] of [
  ["map", 1],
  ["filter", 1],
  ["flatMap", 1],
  ["forEach", 1],
  ["some", 1],
  ["every", 1],
  ["find", 1],
  ["reduce", 1],
  ["take", -1],
  ["take", NaN],
  ["drop", -1],
  ["drop", NaN],
] as [string, any][]) {
  try {
    ip[m].call(makeTracked(`bad:${m}`), arg);
  } catch (e: any) {
    argErrs.push(`${m}:${e.name}`);
  }
}
console.log("argErrs:", argErrs.join(","));

// flatMap rejects strings and closes outer
let fmStrErr = "";
try {
  Iter.from(makeTracked("fmStr")).flatMap(() => "nope").toArray();
} catch (e: any) {
  fmStrErr = e.name;
}
console.log("fmStrErr:", fmStrErr);

// callback throw closes underlying
let cbThrowErr = "";
try {
  Iter.from(makeTracked("cbThrow")).map((x: number) => {
    if (x === 2) throw new Error("boom");
    return x;
  }).toArray();
} catch (e: any) {
  cbThrowErr = e.message;
}
console.log("cbThrowErr:", cbThrowErr);
console.log("closed:", closed.join(","));

// 7. Re-entrancy guard on helper
const reErrs: string[] = [];
const reH: any = ([1, 2].values() as any).map((x: number) => {
  try { reH.next(); } catch (e: any) { reErrs.push(`n:${e.name}`); }
  try { reH.return(); } catch (e: any) { reErrs.push(`r:${e.name}`); }
  return x;
});
console.log("reenter:", reH.toArray().join(","), reErrs.join(","));

// 8. take(-0.5) === take(0), take(Infinity), drop(Infinity)
console.log(
  "edge limits:",
  ([1, 2].values() as any).take(-0.5).toArray().length,
  ([1, 2].values() as any).take(Infinity).toArray().join(","),
  ([1, 2].values() as any).drop(Infinity).toArray().length,
);

// 9. GC stress: chained iterator helpers allocating inside callbacks (for TSN2_GC_STRESS=1)
let gcSum = 0;
for (let round = 0; round < 25; round++) {
  const s = new Set<number>();
  for (let j = 0; j < 20; j++) s.add(round * 20 + j);
  const res = (s.values() as any)
    .map((x: number) => ({ k: `k${x}`, v: x }))
    .filter((o: { k: string; v: number }) => o.v % 3 !== 0)
    .flatMap((o: { k: string; v: number }) => [o.v, o.v + 1])
    .drop(2)
    .take(10)
    .reduce((a: number, b: number) => a + b, 0);
  gcSum += res;
}
console.log("gcSum:", gcSum);
