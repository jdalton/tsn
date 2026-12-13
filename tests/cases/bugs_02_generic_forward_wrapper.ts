// docs/bugs.md (w-nodet): a generic forwarding wrapper whose rest is a tuple type segfaulted.
function wrap<A extends any[], R>(fn: (...a: A) => R): (...a: A) => R {
  return (...a: A): R => fn(...a);
}
const add = wrap((x: number, y: number) => x + y);
console.log(add(1, 2));
const greet = wrap((s: string, n: number) => s.repeat(n));
console.log(greet("ab", 3));
function wrap2(fn: (x: number, y: number) => number) { return (...a: [number, number]) => fn(...a); }
console.log(wrap2((x, y) => x * y)(6, 7));
let calls = 0;
function mustCall<A extends any[], R>(fn: (...a: A) => R): (...a: A) => R { return (...a: A): R => { calls++; return fn(...a); }; }
const f = mustCall((a: string) => a.length);
console.log(f("hello"), calls);
