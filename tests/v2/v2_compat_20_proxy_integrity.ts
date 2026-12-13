// Object.isFrozen / isSealed / isExtensible of a Proxy go through its traps (immer asks isFrozen of its drafts).
export {};
const log: string[] = [];
function traced(target: object): any {
  return new Proxy(target, {
    isExtensible(t) { log.push("isExtensible"); return Reflect.isExtensible(t); },
    ownKeys(t) { log.push("ownKeys"); return Reflect.ownKeys(t); },
    getOwnPropertyDescriptor(t, k) { log.push("gopd " + String(k)); return Reflect.getOwnPropertyDescriptor(t, k); },
    defineProperty(t, k, d) { log.push("define " + String(k)); return Reflect.defineProperty(t, k, d); },
  });
}
function show(what: string, v: unknown) { console.log(what, v, log.join(" ")); log.length = 0; }
const open = traced({ a: 1 });
show("open frozen", Object.isFrozen(open));
show("open sealed", Object.isSealed(open));
show("open ext", Object.isExtensible(open));
const fr = traced(Object.freeze({ a: 1, b: 2 }));
show("frozen frozen", Object.isFrozen(fr));
show("frozen sealed", Object.isSealed(fr));
const se = traced(Object.seal({ a: 1 }));
show("sealed frozen", Object.isFrozen(se));
show("sealed sealed", Object.isSealed(se));
const ne = traced(Object.preventExtensions({ a: 1 }));
show("noext frozen", Object.isFrozen(ne));
show("noext empty", Object.isFrozen(traced(Object.preventExtensions({}))));
const acc = traced(Object.seal({ get x() { return 1; } }));
show("accessor frozen", Object.isFrozen(acc));
const plain = new Proxy(Object.freeze([1, 2]), {});
console.log(Object.isFrozen(plain), Object.isSealed(plain), Object.isFrozen(new Proxy([1], {})), Object.isFrozen(new Proxy(plain, {})));
// the getOwnPropertyDescriptor trap's result is what Object.getOwnPropertyDescriptor / keys / entries / spread / hasOwn see
const hidden = new Proxy({ a: 1, b: 2, c: 3 } as any, {
  getOwnPropertyDescriptor(t, k) { if (k === "b") return undefined; const d = Reflect.getOwnPropertyDescriptor(t, k); if (d && k === "c") d.enumerable = false; return d; },
});
console.log(Object.keys(hidden).join(), JSON.stringify(Object.entries(hidden)), JSON.stringify({ ...hidden }), JSON.stringify(Object.assign({}, hidden)));
console.log(JSON.stringify(Object.getOwnPropertyDescriptor(hidden, "a")), Object.getOwnPropertyDescriptor(hidden, "b"), JSON.stringify(Object.getOwnPropertyDescriptor(hidden, "c")));
console.log(Object.prototype.hasOwnProperty.call(hidden, "a"), Object.prototype.hasOwnProperty.call(hidden, "b"), Object.prototype.propertyIsEnumerable.call(hidden, "c"), JSON.stringify(hidden));
const virt = new Proxy({} as any, {
  ownKeys() { return ["x", "y"]; },
  getOwnPropertyDescriptor(_t, k) { return { value: String(k).toUpperCase(), enumerable: true, configurable: true }; },
  get(_t, k) { return String(k).toUpperCase(); },
});
console.log(Object.keys(virt).join(), JSON.stringify({ ...virt }), JSON.stringify(Object.getOwnPropertyDescriptor(virt, "x")));
let n = 0; for (const k in virt) n += k.length; console.log(n);
try { Object.getOwnPropertyDescriptor(new Proxy({}, { getOwnPropertyDescriptor() { return 1 as any; } }), "q"); } catch (e: any) { console.log(e.constructor.name); }
// spread, object rest and for-in over a Proxy (with and without traps) use its ownKeys / getOwnPropertyDescriptor / get
{
  const sy = Symbol("s");
  const t: any = { a: 1, b: 2, [sy]: 3 };
  Object.defineProperty(t, "hid", { value: 9, enumerable: false });
  const calls: string[] = [];
  const ps: [string, any][] = [
    ["none", new Proxy(t, {})],
    ["get", new Proxy(t, { get(t, k, r) { calls.push("get " + String(k)); return Reflect.get(t, k, r); } })],
    ["keys", new Proxy(t, { ownKeys(t) { calls.push("ownKeys"); return Reflect.ownKeys(t); } })],
    ["desc", new Proxy(t, { getOwnPropertyDescriptor(t, k) { calls.push("gopd " + String(k)); return Reflect.getOwnPropertyDescriptor(t, k); } })],
  ];
  for (const [n, p] of ps) {
    const sp = { ...p }; const s1 = calls.join(" "); calls.length = 0;
    let fi = ""; for (const k in p) fi += k; calls.length = 0;
    const { a, ...rest } = p; calls.length = 0;
    console.log(n, JSON.stringify(sp), sp[sy], "hid" in sp, s1, "|", fi, a, JSON.stringify(rest), rest[sy]);
  }
  const base: any = new Proxy({ x: 1, y: 2 }, {});
  const kid = Object.create(base); kid.z = 3; kid.x = 0;
  let ks = ""; for (const k in kid) ks += k; console.log(ks);
}
