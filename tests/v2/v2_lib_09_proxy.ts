export {};
// Proxy and Reflect: traps, forwarding, receivers, proxies on the prototype chain, revocation

const log: string[] = [];
const target: any = { a: 1, b: "two" };
const p: any = new Proxy(target, {
  get(t: any, k: any, r: any) { log.push("get " + String(k)); return k in t ? t[k] : "dflt:" + String(k); },
  set(t: any, k: any, v: any) { log.push("set " + String(k)); t[k] = v * 2; return true; },
  has(t: any, k: any) { log.push("has " + String(k)); return k === "hidden" ? false : k in t; },
});
console.log(p.a, p.b, p.zzz);
p.c = 21;
console.log(target.c, "a" in p, "hidden" in p, "c" in p);
console.log(log.join(", "));

// no traps: everything forwards to the target
const fwd: any = new Proxy({ x: 1, y: [1, 2, 3] }, {});
fwd.z = 3;
console.log(fwd.x, fwd.y.length, fwd.z, "z" in fwd, Object.keys(fwd), Object.values(fwd));
console.log(fwd);
console.log(typeof fwd, Array.isArray(new Proxy([1, 2], {})), Array.isArray(fwd));

// ownKeys trap drives Object.keys / entries
const ok: any = new Proxy({ q: 1, r: 2, s: 3 }, {
  ownKeys(t: any) { return ["s", "q"]; },
});
console.log(Object.keys(ok), Object.entries(ok), Reflect.ownKeys(ok));

// function proxies: apply / construct
function add(a: number, b: number) { return a + b; }
const padd: any = new Proxy(add, {
  apply(t: any, self: any, args: any[]) { return "sum=" + t(args[0], args[1]); },
});
console.log(padd(2, 3), typeof padd);
function Pt(this: any, x: number) { this.x = x; }
const PP: any = new Proxy(Pt, {
  construct(t: any, args: any[], nt: any) { return { made: args[0] * 10 }; },
});
console.log(new PP(4));
const PF: any = new Proxy(Pt, {});
const inst = new PF(7);
console.log(inst.x, inst instanceof Pt);

// a proxy as the fallback of another proxy's trap, with the original receiver
const protoTrap: any = new Proxy({}, {
  get(t: any, k: any, r: any) { return "proto:" + String(k) + ":" + (r === holder); },
});
const holder: any = { own: 1 };
const chained: any = new Proxy(holder, {
  get(t: any, k: any, r: any) { return k in t ? t[k] : Reflect.get(protoTrap, k, t); },
});
console.log(chained.own, chained.miss);

// a proxy as an instance's [[Prototype]] (F.prototype = proxy): misses on the instance reach its traps with the
// instance as the receiver; own properties are found first
const plog: string[] = [];
const protoProxy: any = new Proxy({ inherited: "from target" }, {
  get(t: any, k: any, r: any) { plog.push("get " + String(k)); return k in t ? t[k] + (r === obj ? " (recv ok)" : "") : "trap:" + String(k); },
  set(t: any, k: any, v: any, r: any) { plog.push("set " + String(k)); t["seen_" + String(k)] = v; return true; },
  has(t: any, k: any) { plog.push("has " + String(k)); return String(k).startsWith("h"); },
});
function F(this: any) { this.own = "mine"; }
(F as any).prototype = protoProxy;
const obj: any = new (F as any)();
console.log(obj.own, obj.inherited, obj.missing);
obj.own = "changed";
obj.fresh = 5;
console.log(obj.own, obj.fresh, protoProxy.seen_fresh, "own" in obj, "hello" in obj, "nope" in obj);
console.log(obj instanceof (F as any), Object.getPrototypeOf(obj) === protoProxy, Object.keys(obj));
console.log(plog.join(", "));

// the same access site sees every trap call (nothing cached for proxies), and a site that saw ordinary objects first
let calls = 0;
const counting: any = new Proxy({}, { get(t: any, k: any) { calls++; return calls; } });
function readX(o: any) { return o.x; }
const seq: number[] = [];
for (let i = 0; i < 3; i++) seq.push(readX({ x: 100 + i }));
for (let i = 0; i < 3; i++) seq.push(readX(counting));
for (let i = 0; i < 2; i++) seq.push(readX(obj), readX({ x: -1 }));
console.log(seq.join(" "));

// Reflect
const o: any = { n: 1 };
console.log(Reflect.get(o, "n"), Reflect.set(o, "m", 5), o.m, Reflect.has(o, "m"), Reflect.has(o, "zz"));
console.log(Reflect.ownKeys(o), Reflect.ownKeys([7, 8]), Reflect.getPrototypeOf(o) === Object.prototype);
console.log(Reflect.apply(add, undefined, [10, 20]), Reflect.construct(Pt, [9]).x, Reflect.isExtensible(o));
const getterObj: any = { base: 100 };
const recv: any = { base: 1 };
console.log(Reflect.get(new Proxy(getterObj, {}), "base", recv));

// a set trap returning false: Reflect.set reports it (assignment would throw; no try/catch in v2 yet)
const ro: any = new Proxy({}, { set() { return false; } });
console.log(Reflect.set(ro, "k", 1));

// revocation
const r = Proxy.revocable({ v: 1 }, {});
const rp: any = r.proxy;
console.log(rp.v);
r.revoke();
console.log(rp);

// [[Delete]]: the deleteProperty trap, forwarding, Reflect.deleteProperty
const dlog: string[] = [];
const dt: any = { a: 1, b: 2, c: 3 };
const dp: any = new Proxy(dt, { deleteProperty(t: any, k: any) { dlog.push("delete " + String(k)); delete t[k]; return true; } });
delete dp.a;
console.log(Object.keys(dt), dlog.join(","), Reflect.deleteProperty(dp, "b"), Object.keys(dt));
const df: any = new Proxy({ x: 1, y: 2 }, {});
delete df.x;
console.log(Object.keys(df), Reflect.deleteProperty([1, 2], "length"), Reflect.deleteProperty({ q: 1 }, "q"));

// own property descriptors and Object.hasOwn
const dsc: any = { v: 1 };
console.log(Object.getOwnPropertyDescriptor(dsc, "v"), Object.getOwnPropertyDescriptor(dsc, "nope"));
console.log(Object.getOwnPropertyDescriptor([5], 0), Object.getOwnPropertyDescriptor([5], "length"));
console.log(Reflect.getOwnPropertyDescriptor(new Proxy(dsc, {}), "v"), Object.hasOwn(dsc, "v"), Object.hasOwn(dsc, "toString"), Object.hasOwn("ab" as any, 1));
