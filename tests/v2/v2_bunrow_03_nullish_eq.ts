// `x == null` / `x != undefined` and optional chaining against values of every kind: null and undefined equal each other
// and nothing else; an object's valueOf / toString is not called
let calls = 0;
const tricky = { valueOf() { calls++; return null; }, toString() { calls++; return "null"; } };
const vals: any[] = [null, undefined, 0, -0, NaN, "", "null", "undefined", false, true, [], [null], {}, tricky, 0n, Symbol("s"), () => 1];
const out: string[] = [];
for (const v of vals) {
  const a = v == null, b = v != null, c = null == v, d = v == undefined, e = undefined != v;
  out.push(`${typeof v}:${a ? 1 : 0}${b ? 1 : 0}${c ? 1 : 0}${d ? 1 : 0}${e ? 1 : 0}`);
}
console.log(out.join(" "), "calls", calls);

class Cbs { onx?: (n: number) => number; isIn?(): boolean { return false; } }
class P {
  cbs: any; n = 0;
  constructor(cbs: any) { this.cbs = cbs; }
  step(c: number) {
    const s = this.cbs.isIn?.() ? -1 : c | 32;
    this.n += s + (this.cbs.onx?.(c) ?? 7);
    if (this.cbs.missing == null) this.n++;
    if (this.cbs.zero != undefined) this.n += 1000;
  }
}
const ps = [new P(new Cbs()), new P({ isIn: () => true, onx: (n: number) => n * 2, zero: 0 }), new P({ isIn: null, onx: undefined, zero: null })];
for (const p of ps) { for (let i = 0; i < 50; i++) p.step(i); console.log(p.n); }
function eqAny(x: any, y: any) { return [x == y, x != y, y == x]; }
console.log(JSON.stringify([eqAny(null, undefined), eqAny(0, null), eqAny(tricky, null), eqAny(undefined, undefined), eqAny("", undefined)]), calls);
