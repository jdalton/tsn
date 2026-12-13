// The built-ins behind predict_bctor.rs replaced by the program: WeakMap.prototype.get / WeakSet.prototype.add written,
// a global Array replaced inside a function — then the sites are not modeled (`intact` / `global_fixed`) and the
// program's own functions run with the stored values.
export {};
const out: string[] = [];
const log: string[] = [];
const origGet = WeakMap.prototype.get;
WeakMap.prototype.get = function (this: WeakMap<object, unknown>, k: object) {
  const v = origGet.call(this, k) as { n: number } | undefined;
  if (v) { v.n++; log.push('get'); }
  return v;
};
const origAdd = WeakSet.prototype.add;
WeakSet.prototype.add = function (this: WeakSet<object>, k: object) {
  (k as any).tagged = true;
  return origAdd.call(this, k);
};
const m = new WeakMap<object, { n: number }>();
const key = { id: 1 };
const val = { n: 10 };
m.set(key, val);
out.push(String(m.get(key)!.n), String(val.n), log.join(','));
const s = new WeakSet<object>();
const o = { id: 2 };
s.add(o);
out.push(String((o as any).tagged), String(s.has(o)));
const saved = Array;
function make() { return new Array(3); }
out.push(String(make().length));
(globalThis as any).Array = function (n: number) { return { fake: n }; };
out.push(JSON.stringify(make()));
(globalThis as any).Array = saved;
console.log(out.join('\n'));
