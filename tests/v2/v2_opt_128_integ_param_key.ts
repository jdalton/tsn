// The key of `o[k]` on an unknown object is a parameter whose every direct caller passes a constant (predict_inh.rs
// may_name: `const_strs`). One caller passes "freeze": the read may be Object.freeze as a value, so the whole-program
// flag of predict_integ.rs is set and escaped arrays get no unchecked element store; the frozen array refuses the write
// with Node's TypeError. (A caller passing only other names would leave the flag clear: no output can show that.)
export {};
const out: string[] = [];
const err = (f: () => unknown): string => {
  try { return 'no throw ' + String(f()); } catch (e) { return (e as Error).constructor.name + ': ' + (e as Error).message; }
};
const keep: unknown[] = [];
(globalThis as any).__keep = keep;

function put(a: number[], i: number, v: number) { a[i] = v; }
function byName(o: any, n: string): any { return o[n]; }

const a = [1, 2, 3, 4];
const b = [5, 6, 7, 8];
keep.push(a, b);
let s = 0;
for (let r = 0; r < 1000; r++) {
  put(a, r & 3, r);
  put(b, (r + 1) & 3, r);
  s += a[r & 3] + b[(r + 1) & 3];
}
out.push(String(s), a.join(','), b.join(','));
const O: any = (globalThis as any)['Object'];
const isFrozen = byName(O, 'isFrozen');
const freeze = byName(O, 'freeze');
out.push(String(isFrozen(keep[0])));
freeze(keep[0]);
out.push(err(() => put(a, 1, 9)), a.join(','), String(isFrozen(keep[0])), String(isFrozen(keep[1])));
put(b, 2, 70);
out.push(b.join(','));
console.log(out.join('\n'));
