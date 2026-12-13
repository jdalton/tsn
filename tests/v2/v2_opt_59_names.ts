// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// Method calls on receivers of unknown class: the only function of that name in the program is probably the target, not certainly.
const log: string[] = [];
function att(tag: string, f: () => any): void { let s: string; try { s = String(f()); } catch (e) { s = "!" + (e as Error).name + ":" + (e as Error).message; } log.push(tag + "=" + s); }
class K { n: any; constructor(n: any) { this.n = n; } uniq(a: any, b: any, c: any): any { return [this === undefined ? "u" : (this as any).n, a, b, c].join("/"); } rest(...r: any[]): any { return r.length + ":" + r.join(); } args(): any { return arguments.length + "," + arguments[1]; } dflt(a = 5, b = a + 1): any { return a + b; } boom(): any { throw new RangeError("boom"); } static only(x: any): any { return "st" + x; } get val(): any { return (z: any) => "val" + z; } }
const un = (x: any): any => JSON.parse(JSON.stringify({ x })) && x;   // a value the compiler knows nothing about
const pool: any[] = [new K(1), { n: 2, uniq: (...a: any[]) => "lit" + a.length }, Object.create(new K(3)), { uniq: 7 }, {}, null, undefined, "s", 5, [1], new Proxy(new K(4), {}), { uniq: K.prototype.uniq, n: 6 }, { get uniq() { return K.prototype.uniq; }, n: 8 }, { get uniq() { throw new TypeError("getter"); } }, Object.assign(() => 1, { uniq: K.prototype.uniq }), { uniq: K.prototype.uniq.bind({ n: "bound" }) }, { uniq: class { } }, { uniq: new Proxy(K.prototype.uniq, {}), n: "px" }];
for (let r = 0; r < 3; r++) for (let i = 0; i < pool.length; i++) {
  if (i === 17) continue;
  att(r + "." + i, () => un(pool[i]).uniq(1, 2, 3)); att("few", () => un(pool[i]).uniq("a")); att("none", () => un(pool[i]).uniq()); att("many", () => un(pool[i]).uniq(1, 2, 3, 4, 5));
}
const k = un(new K(9));
att("rest", () => k.rest(1, 2, 3) + k.rest()); att("args", () => k.args(1, 2) + k.args()); att("dflt", () => k.dflt() + k.dflt(1) + k.dflt(undefined, 2) + k.dflt(1, 2, 3)); att("boom", () => k.boom()); att("only", () => un(K).only(3)); att("val", () => k.val(1));
att("order", () => { const o: string[] = []; const f = (): any => { o.push("recv"); return k; }; f().uniq((o.push("a"), 1), (o.push("b"), 2)); return o.join(); });
K.prototype.uniq = function (this: any, a: any): any { return "patched" + a; } as any;
att("patched", () => un(new K(1)).uniq(4)); delete (K.prototype as any).uniq; att("deleted", () => un(new K(1)).uniq(4));
// a class's methods and fields are defined, not assigned: no setter or read-only key of a prototype is asked
class Base { static set sm(_v: any) { log.push("setter sm"); } set m(_v: any) { log.push("setter m"); } set f(_v: any) { log.push("setter f"); } get r(): string { return "base r"; } }
class Der extends (Base as any) { static sm(): string { return "Der.sm"; } m(): string { return "Der.m"; } f = "Der.f"; r = "Der.r"; constructor(x?: any) { super(x); } }
const d: any = new Der(); log.push(d.m(), d.f, d.r, (Der as any).sm(), Object.keys(d).join());
class Ret { constructor(x: any) { return x; } }
class Sub extends (Ret as any) { added = "added"; toString2 = 1; constructor(x: any) { super(x); } }
const host: any = { old: 1 }; new Sub(host); log.push(Object.keys(host).join()); const fz = Object.freeze({ a: 1 }); att("frozen", () => new Sub(fz));
class Comp { ["c" + 1](): string { return "c1"; } ["d1"] = "d1"; static ["e1"] = "e1"; } log.push((new Comp() as any).c1(), (new Comp() as any).d1, (Comp as any).e1);
const lit: any = { __proto__: { set p(_v: any) { log.push("no"); } }, p: 1, q() { return "q"; } }; log.push(lit.p + lit.q());
new Sub(Object.prototype); log.push(String(({} as any).added)); delete (Object.prototype as any).added; delete (Object.prototype as any).toString2; log.push(String(({} as any).added));
console.log(log.join("\n"));
