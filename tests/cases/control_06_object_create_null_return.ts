// A dictionary made by Object.create(null) inside a function and returned (directly, through `as`, or from a generic) must outlive the call.
function mk(o: Record<string, any>): Record<string, any> {
  const r: Record<string, any> = Object.create(null);
  for (const k in o) r[k] = o[k];
  return r;
}
function mk2<T>(o: T): T {
  const r: Record<string, any> = Object.create(null);
  for (const k in o) r[k] = o[k];
  return r as T;
}
function fill(n: number): Record<string, number> {
  const d: Record<string, number> = Object.create(null);
  for (let i = 0; i < n; i++) d["k" + i] = i * i;
  return d;
}
const base: Record<string, any> = { b: 1, s: "two" };
const c = mk(base);
const junk: number[] = [];
for (let i = 0; i < 50; i++) junk.push(i);
console.log(JSON.stringify(c), Object.keys(c).length);
const c2 = mk2(base);
console.log(JSON.stringify(c2));
for (const k in c2) console.log(k, c2[k]);
const f = fill(5);
const g = fill(3);
console.log(JSON.stringify(f), JSON.stringify(g), Object.getPrototypeOf(f) === null);
