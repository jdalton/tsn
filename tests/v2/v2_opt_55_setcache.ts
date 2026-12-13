export {};
// One write site sees receivers of many classes while prototypes change under it: the write cache must not keep a stale answer.
const log: string[] = [];
function wr(o: any, v: any): void { o.k = v; }
function wrk(o: any, k: any, v: any): void { o[k] = v; }
function att(tag: string, f: () => any): void { let s: string; try { s = String(f()); } catch (e) { s = "!" + (e as Error).name + ":" + (e as Error).message; } log.push(tag + "=" + s); }
function show(o: any): string { return Object.keys(o).map((k) => k + ":" + String(Object.getOwnPropertyDescriptor(o, k)!.value)).join(","); }
class A { a = 1; }
class B extends A { b = 2; }
class S { got: any; set k(v: any) { this.got = "set" + v; } get k(): any { return this.got; } }
class T extends S { t = 1; }
function make(): any[] { return [{}, { x: 1 }, new A(), new B(), new S(), new T(), Object.create(null), Object.create({ k: "inherited" }), Object.create(new B()), () => 1, [1], new Map()]; }
function round(tag: string): void {
  for (let r = 0; r < 3; r++) {
    let i = 0;
    for (const o of make()) { const n = i++; att(tag + r + "." + n, () => { wr(o, r); wrk(o, "k2", r); wrk(o, "k", r + 1); return (typeof o === "function" || Array.isArray(o) ? "" : show(o)) + "|" + String(o.k) + "|" + String(o.got); }); }
  }
}
round("plain");
// a setter appears on a prototype, then a read-only property, then neither
Object.defineProperty(B.prototype, "k", { set(this: any, v: any) { Object.defineProperty(this, "viaB", { value: v, enumerable: true, configurable: true }); }, get() { return "B"; }, configurable: true });
round("setterB");
Object.defineProperty(B.prototype, "k", { value: "ro", writable: false, configurable: true });
round("roB");
delete (B.prototype as any).k;
round("noB");
Object.defineProperty(A.prototype, "k", { value: "roA", writable: false, configurable: true });
round("roA");
Object.defineProperty(A.prototype, "k", { writable: true });
round("rwA");
delete (A.prototype as any).k;
Object.defineProperty(Object.prototype, "k", { set(this: any, v: any) { Object.defineProperty(this, "viaO", { value: v, enumerable: true, configurable: true }); }, get() { return "O"; }, configurable: true });
round("setterO");
delete (Object.prototype as any).k;
round("noO");
// the prototype of one of the objects is replaced
const p1: any = {}, p2: any = { set k(v: any) { p2v.push(v); } }, p2v: any[] = [];
const q1 = Object.create(p1), q2 = Object.create(p1), q3 = Object.create(p1);
wr(q1, 1); Object.setPrototypeOf(p1, p2); wr(q2, 2); Object.setPrototypeOf(p1, null); wr(q3, 3);
log.push(show(q1), show(q2), show(q3), p2v.join());
// frozen, sealed, not extensible
for (let r = 0; r < 3; r++) {
  for (const mk of [() => Object.freeze({ k: 0 }), () => Object.seal({ k: 0 }), () => Object.seal({ z: 0 }), () => Object.preventExtensions({ z: 0 }), () => Object.freeze(new A()), () => ({ z: 0 })])
    att("integ" + r, () => { const o = mk(); wr(o, 7); return show(o); });
}
// an object that becomes a prototype afterwards; a write through a prototype that is itself written
const base: any = { z: 1 }; const kid = Object.create(base);
for (let r = 0; r < 3; r++) { wr(kid, r); wr(base, "b" + r); log.push(kid.k + "/" + base.k); delete kid.k; log.push(String(kid.k)); delete base.k; log.push(String(kid.k)); }
// read-only own property made on an object whose class was cached
const ro1: any = { z: 1 }, ro2: any = { z: 1 }; wr(ro1, 1); wr(ro2, 1); wr(ro1, 2);
Object.defineProperty(ro2, "k", { writable: false }); att("ro2", () => wr(ro2, 3)); att("ro1", () => { wr(ro1, 3); return ro1.k; });
// more keys than inline slots
for (let r = 0; r < 4; r++) { const o: any = {}; for (let i = 0; i < 40; i++) wrk(o, "p" + i, i + r); log.push(Object.keys(o).length + ":" + o.p0 + ":" + o.p39); }
// index keys, symbols, proxies in the chain
const sym = Symbol("s");
for (let r = 0; r < 3; r++) { const o: any = { b: 1 }; wrk(o, "2", "two"); wrk(o, 1, "one"); wrk(o, sym, r); wrk(o, "a", 1); log.push(Object.keys(o).join() + o[sym]); }
const seen: string[] = [];
const viaPx = () => Object.create(new Proxy({}, { set(_t, k, v, rcv) { seen.push(String(k) + v); return Reflect.defineProperty(rcv, k, { value: v, writable: true, enumerable: true, configurable: true }); } }));
for (let r = 0; r < 3; r++) { const o = viaPx(); wr(o, r); log.push(show(o)); }
log.push(seen.join());
console.log(log.join("\n"));
