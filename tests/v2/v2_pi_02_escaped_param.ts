export {};
// an object passed to a function that also escapes (its parameter is "anything") must be treated as escaping too:
// the function adds a key the literal does not have
function f(p: any) {
  p.x = 1;
}
(globalThis as any).keep = f;
const o: any = { a: 1 };
f(o);
console.log(o.x, JSON.stringify(o));
function g(q: any) {
  q.a = "s";
}
(globalThis as any).keep2 = g;
const n = { a: 2 };
g(n);
console.log(n.a, typeof n.a);
