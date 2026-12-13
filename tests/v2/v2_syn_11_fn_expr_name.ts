export {};
// a named function expression sees its own name (a binding of the closure), at module level and nested
const f = function fact(n: number): number { return n <= 1 ? 1 : n * fact(n - 1); };
console.log(f(5), f.name);
function outer(k: number) {
  const g = function loop(i: number, acc: number[]): number[] {
    if (i >= k) return acc;
    acc.push(i);
    return loop(i + 1, acc);
  };
  return g(0, []);
}
console.log(outer(4));
// the name is visible inside arrows nested in it, and does not leak outside
const h = function walk(t: { kids: unknown[] }): number {
  let n = 1;
  t.kids.forEach((c) => { n += walk(c as { kids: unknown[] }); });
  return n;
};
console.log(h({ kids: [{ kids: [] }, { kids: [{ kids: [] }] }] }));
const self = function me() { return me; };
console.log(self() === self, typeof self);
// an anonymous function expression is unaffected
const anon = function (x: number) { return x + 1; };
console.log(anon(1), anon.name);
