// A call in a loop whose callee is either an unknown value or a local arrow function (`const eq = typeof f === 'function'
// ? f : (a, b) => ...`, yaml's mapIncludes): IPred::DirectGuard calls the arrow's direct entry when the callee is it, else
// the generic call — a user function, a bound function, a class (TypeError), a non-function (TypeError), `this` of each.
"use strict";
type Eq = (a: any, b: any) => boolean;
function includes(items: any[], search: any, opt: { eq?: any }): boolean {
  const eq: Eq = typeof opt.eq === "function" ? opt.eq : (a: any, b: any) => a === b || (typeof a === "object" && a !== null && typeof b === "object" && b !== null && a.v === b.v);
  for (let i = 0; i < items.length; i++) if (eq(items[i], search)) return true;
  return false;
}
function count(items: any[], f: any): number {
  const g = f ?? ((x: number) => x > 2);
  let n = 0;
  for (const x of items) if (g(x)) n++;
  return n;
}
const objs = Array.from({ length: 50 }, (_, i) => ({ v: i }));
console.log(includes(objs, { v: 49 }, {}), includes(objs, { v: 50 }, {}), includes([1, 2, 3], 3, {}));
console.log(includes(objs, { v: 7 }, { eq: (a: any, b: any) => a.v === b.v + 1 }), includes(objs, 3, { eq: 5 }));
const holder = { k: 10, eq(this: any, a: any, b: any) { return a.v === b - this.k; } };
console.log(includes(objs, 13, { eq: holder.eq.bind(holder) }));
console.log(count([1, 2, 3, 4, 5], undefined), count([1, 2, 3, 4, 5], (x: number) => x % 2 === 0), count([1, 5], null));
try { count([1], 42); } catch (e: any) { console.log(e instanceof TypeError, e.message); }
try { count([1], class A {}); } catch (e: any) { console.log(e instanceof TypeError); }
try { count([1], {}); } catch (e: any) { console.log(e instanceof TypeError, e.message); }
function thisOf(fs: any[]): string {
  const out: string[] = [];
  for (const f of fs) {
    const h = f ?? function (this: any) { return typeof this; };
    out.push(String(h()));
  }
  return out.join(",");
}
console.log(thisOf([null, function (this: any) { return this === undefined; }, undefined, () => 1]));
let calls = 0;
const arrow = (a: number) => { calls++; return a > 100; };
function many(f: any): number { const g = typeof f === "function" ? f : arrow; let n = 0; for (let i = 0; i < 1000; i++) if (g(i)) n++; return n; }
console.log(many(null), calls, many((i: number) => i < 10), calls);
