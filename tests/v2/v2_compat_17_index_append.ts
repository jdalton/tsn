// a[i] = v with i at or past the end of the array: appended (no hole), or the gap is holes; frozen / sealed / non-extensible
// arrays refuse; other keys keep their meaning (rrule's repeat fills arrays this way).
export {};
function repeat(value: any, times: number): any[] {
  const array: any[] = [];
  for (let i = 0; i < times; i++) array[i] = value;
  return array;
}
const r = repeat(null, 5);
console.log(r.length, JSON.stringify(r));
const n = repeat(7, 1000);
console.log(n.length, n[0], n[999], n.reduce((a, b) => a + b, 0));
const o = repeat({ a: 1 }, 3);
console.log(JSON.stringify(o), o[0] === o[2]);

function put(a: any, k: any, v: any) { a[k] = v; }
const g: any[] = [1, 2];
put(g, 5, "x");
console.log(g.length, 3 in g, 5 in g, JSON.stringify(g), Object.keys(g).join());
put(g, 6, 1.5); put(g, 7, "s");
console.log(g.length, JSON.stringify(g));
const d: any[] = [];
put(d, 0, 1.5); put(d, 1, 2.5); put(d, 2, 3);
console.log(d.length, d.join(), d.includes(2.5));
put(d, -1, "neg"); put(d, 1.5, "frac"); put(d, 4294967295, "big"); put(d, "3", "str");
console.log(d.length, Object.keys(d).join(), d[3]);

const fz = Object.freeze([1, 2]);
try { put(fz, 2, 3); console.log("no throw"); } catch (e: any) { console.log(e.constructor.name, fz.length); }
const sl = Object.seal([1, 2]);
try { put(sl, 2, 3); console.log("no throw"); } catch (e: any) { console.log(e.constructor.name, sl.length); }
const ne = Object.preventExtensions([1, 2]);
try { put(ne, 2, 3); console.log("no throw"); } catch (e: any) { console.log(e.constructor.name, ne.length); }
put(ne, 1, 9); console.log(ne.join());
let big: any[] = [];
for (let i = 0; i < 100000; i++) put(big, i, i & 1 ? "s" + (i & 7) : i);
let cs = 0; for (let i = 0; i < big.length; i++) cs += typeof big[i] === "string" ? big[i].length : big[i] & 3;
console.log(big.length, cs);
