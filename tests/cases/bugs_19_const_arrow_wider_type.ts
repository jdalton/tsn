// docs/bugs.md: a module-level const arrow function whose declared type has more parameters and a different return
// representation than the arrow itself: the direct call used the declared signature, the body the arrow's own (invalid C)
let calls = 0;
const h: (s: string) => unknown = (): undefined => { calls++; return undefined; };
const r = h("x");
console.log(calls, r === undefined, typeof r);
const k: (a: number, b: number) => unknown = (a: number): number => a * 2;
console.log(k(3, 4));
