export {};
// the iteration protocol on user objects: Symbol.iterator, next / return, IteratorClose on break / return / throw /
// labeled jumps, spread and destructuring of generators, yield* over user iterables, finally around labeled jumps
function* nums(n: number) {
  try {
    for (let i = 0; i < n; i++) yield i;
  } finally {
    console.log("nums finally", n);
  }
}
for (const x of nums(2)) console.log("a", x);
for (const x of nums(5)) {
  if (x === 1) break;
  console.log("b", x);
}
function firstOver(lim: number): number {
  for (const x of nums(10)) if (x > lim) return x;
  return -1;
}
console.log("firstOver", firstOver(2));
try {
  for (const x of nums(10)) if (x === 2) throw new Error("boom " + x);
} catch (e) {
  console.log("caught", (e as Error).message);
}
outer: for (const a of [1, 2]) {
  for (const x of nums(3)) {
    if (x === 1) continue outer;
    console.log("c", a, x);
  }
}
// a hand-written iterator with return()
class Range {
  constructor(private lo: number, private hi: number) {}
  [Symbol.iterator](): Iterator<number> {
    let i = this.lo;
    const hi = this.hi;
    return {
      next: () => (i < hi ? { value: i++, done: false } : { value: undefined, done: true }),
      return: () => {
        console.log("range return at", i);
        return { value: undefined, done: true };
      },
    };
  }
}
let sum = 0;
for (const v of new Range(0, 5)) sum += v;
console.log("sum", sum);
for (const v of new Range(10, 20)) if (v === 12) break;
console.log([...new Range(3, 6)], [...nums(3)]);
const [p, q] = nums(4);
console.log("destructured", p, q);
function* deleg() {
  yield* new Range(7, 9);
  yield* { [Symbol.iterator]: () => nums(1) };
}
console.log([...deleg()]);
// errors: a non-object result, a return() that throws on break, an exception from next() does not close
const bad = { [Symbol.iterator]: () => ({ next: () => 5 as any }) };
try {
  for (const _ of bad) console.log("never");
} catch (e) {
  console.log(String(e));
}
const noisy = {
  [Symbol.iterator]() {
    return {
      next: () => ({ value: 1, done: false }),
      return: (): IteratorResult<number> => {
        throw new Error("return threw");
      },
    };
  },
};
try {
  for (const _ of noisy) break;
} catch (e) {
  console.log("break:", (e as Error).message);
}
try {
  for (const _ of noisy) throw new Error("body threw");
} catch (e) {
  console.log("throw:", (e as Error).message);
}
let closed = 0;
const failing = {
  [Symbol.iterator]() {
    return {
      next: (): IteratorResult<number> => {
        throw new Error("next threw");
      },
      return: () => {
        closed++;
        return { value: undefined, done: true };
      },
    };
  },
};
try {
  for (const _ of failing) console.log("never");
} catch (e) {
  console.log((e as Error).message, "closed", closed);
}
// labeled break / continue through finally blocks
lab: for (let i = 0; i < 3; i++) {
  try {
    if (i === 1) continue lab;
    if (i === 2) break lab;
    console.log("body", i);
  } finally {
    console.log("finally", i);
  }
}
blk: {
  try {
    break blk;
  } finally {
    console.log("block finally");
  }
}
const g = nums(3);
console.log(typeof g[Symbol.iterator], g[Symbol.iterator]() === g);
