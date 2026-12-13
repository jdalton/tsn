// The groups of v2_size_04 named by the program: Math, Map / Set, the case methods, Proxy, Reflect (src/emit_c.rs
// group_inits), with proxies met by the runtime's own object operations (rt/tsn2_obj.h tsn2_pxh).
console.log(Math.max(1, 5, 3), Math.floor(-1.5), Math.hypot(3, 4), typeof Math.random(), Math.PI.toFixed(3));
const m = new Map<string, number>([["a", 1]]);
m.set("b", 2);
const s = new Set([1, 2, 2, 3]);
console.log(m, s, [...m.keys()], [...s].length, m.get("b"), s.has(3), (Map as any).groupBy([1, 2, 3], (x: number) => (x % 2 ? "odd" : "even")));
console.log("Ab".toUpperCase(), "Ab".toLowerCase(), "ß".toLocaleUpperCase(), "İ".toLocaleLowerCase().length);
const log: string[] = [];
const target: any = { a: 1, b: 2 };
const px: any = new Proxy(target, {
  get(t, k, r) { log.push("get " + String(k)); return Reflect.get(t, k, r); },
  set(t, k, v, r) { log.push("set " + String(k)); return Reflect.set(t, k, v, r); },
  has(t, k) { log.push("has " + String(k)); return k in t; },
  deleteProperty(t, k) { log.push("delete " + String(k)); return delete t[k]; },
  ownKeys(t) { log.push("ownKeys"); return Reflect.ownKeys(t); },
});
px.c = px.a + 1;
console.log("b" in px, delete px.b, Object.keys(px), JSON.stringify(log));
const fp = new Proxy(function (x: number) { return x * 2; }, { apply(t, th, args) { return (t as any)(...args) + 1; } });
console.log(fp(10), Reflect.has({ q: 1 }, "q"), Reflect.ownKeys({ r: 1, [Symbol.iterator]: 0 }).length);
const { proxy, revoke } = Proxy.revocable({}, {});
revoke();
try { (proxy as any).x; } catch (e) { console.log((e as Error).message); }
console.log(Object.isExtensible(new Proxy({}, {})), Object.getPrototypeOf(new Proxy([], {})) === Array.prototype);
