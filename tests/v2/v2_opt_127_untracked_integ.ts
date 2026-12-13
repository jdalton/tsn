// An array that escaped may be frozen, sealed or made non-extensible by code the solver does not follow: a built-in
// called through a value (`const f = Object.freeze`), through an unknown receiver (`R.preventExtensions(x)`) or a
// computed key (`Object[k](x)`). Then no escaped array gets an unchecked element store (docs/design-v2-ir.md §3.5,
// predict_integ.rs): the write throws Node's TypeError and the array is unchanged. (Sloppy code would fail silently;
// v2 gives every failed [[Set]] strict semantics, so that half is not tested here.)
export {};
const out: string[] = [];
const err = (f: () => unknown): string => {
  try { return 'no throw ' + String(f()); } catch (e) { return (e as Error).constructor.name + ': ' + (e as Error).message; }
};
const keep: unknown[] = [];
(globalThis as any).__keep = keep; // what keep holds escapes

// one writer per case: at most 4 array sites reach each (its parameter stays a set of sites, its store is proven)
function put1(a: number[], i: number, v: number) { a[i] = v; }
function put2(a: number[], i: number, v: number) { a[i] = v; }
function put3(a: number[], i: number, v: number) { a[i] = v; }
function put4(a: number[], i: number, v: number) { a[i] = v; }

// 1. Object.freeze kept in a variable, called on what keep holds
const a1 = [1, 2, 3, 4];
const b1 = [5, 6, 7, 8];
keep.push(a1, b1);
let s1 = 0;
for (let r = 0; r < 1000; r++) {
  put1(a1, r & 3, r);
  put1(b1, (r + 1) & 3, r);
  s1 += a1[r & 3] + b1[(r + 1) & 3];
}
out.push(String(s1), a1.join(','), b1.join(','));
const fr: (x: unknown) => unknown = Object.freeze;
fr(keep[0]);
fr(keep[1]);
out.push(err(() => put1(a1, 1, 9)), a1.join(','), err(() => put1(b1, 0, 3)), b1.join(','), String(Object.isFrozen(a1)));

// 2. Reflect reached as an unknown value: preventExtensions, then a write to a hole adds an element (others still work)
const a2 = [1, 2, 3, 4];
const b2 = [1, 2, 3, 4];
delete (a2 as any)[1];
delete (b2 as any)[2];
keep.push(a2, b2);
const R: any = (globalThis as any)['Reflect'];
out.push(String(R.preventExtensions(keep[2])), String(R.preventExtensions(keep[3])));
put2(a2, 0, 7);
out.push(err(() => put2(a2, 1, 9)), JSON.stringify(a2), err(() => put2(b2, 2, 5)), JSON.stringify(b2));

// 3. Object.seal by a computed key: existing elements stay writable, a hole cannot be filled
const a3 = [10, 20, 30];
const b3 = [10, 20, 30];
delete (a3 as any)[2];
delete (b3 as any)[0];
keep.push(a3, b3);
const name = ['se', 'al'].join('');
(Object as any)[name](keep[4]);
(Object as any)[name](keep[5]);
put3(a3, 1, 21);
out.push(err(() => put3(a3, 2, 9)), JSON.stringify(a3), err(() => put3(b3, 0, 2)), JSON.stringify(b3), String(Object.isSealed(a3)));

// 4. an array that never escapes still takes its stores
const local = [0, 0, 0];
for (let r = 0; r < 1000; r++) put4(local, r % 3, r);
out.push(local.join(','));
console.log(out.join('\n'));
