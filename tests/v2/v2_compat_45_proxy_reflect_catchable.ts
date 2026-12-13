// TypeErrors of Proxy / Reflect are catchable (they ended the program: a revoked proxy, Reflect.* on a primitive,
// Reflect.construct of a non-constructor, a trap result Proxy rejects, new Proxy / Proxy() misuse)
const t = (name: string, f: () => unknown): void => {
  try { const v = f(); console.log(name, "->", typeof v === "object" && v !== null ? Object.prototype.toString.call(v) : String(v)); }
  catch (e) { console.log(name, "!", (e as Error).constructor.name + ": " + (e as Error).message); }
};
const { proxy, revoke } = Proxy.revocable({ a: 1 } as any, {});
const { proxy: fp, revoke: frevoke } = Proxy.revocable(function () { return 1; } as any, {});
console.log(proxy.a);
revoke(); frevoke();
t("get", () => proxy.a);
t("set", () => { proxy.a = 2; return proxy; });
t("has", () => "a" in proxy);
t("delete", () => delete proxy.a);
t("keys", () => Object.keys(proxy));
t("ownKeys", () => Reflect.ownKeys(proxy));
t("getPrototypeOf", () => Object.getPrototypeOf(proxy));
t("setPrototypeOf", () => Object.setPrototypeOf(proxy, null));
t("isExtensible", () => Object.isExtensible(proxy));
t("preventExtensions", () => Object.preventExtensions(proxy));
t("gopd", () => Object.getOwnPropertyDescriptor(proxy, "a"));
t("defineProperty", () => Object.defineProperty(proxy, "b", { value: 1 }));
t("isArray", () => Array.isArray(proxy));
t("call", () => fp());
t("construct", () => new fp());
t("spread", () => ({ ...proxy }));
t("for-in", () => { const r: string[] = []; for (const k in proxy) r.push(k); return r.join(); });
for (const [n, f] of [["get", () => Reflect.get(1 as any, "a")], ["set", () => Reflect.set("s" as any, "a", 1)], ["has", () => Reflect.has(null as any, "a")],
  ["ownKeys", () => Reflect.ownKeys(undefined as any)], ["getPrototypeOf", () => Reflect.getPrototypeOf(1 as any)], ["isExtensible", () => Reflect.isExtensible(true as any)],
  ["deleteProperty", () => Reflect.deleteProperty(1 as any, "a")], ["getOwnPropertyDescriptor", () => Reflect.getOwnPropertyDescriptor(1 as any, "a")]] as [string, () => unknown][]) t("Reflect." + n, f);
function F(this: any) { this.x = 1; }
t("construct newTarget object", () => Reflect.construct(F as any, [], {} as any));
t("construct newTarget Math.max", () => Reflect.construct(F as any, [], Math.max as any));
t("construct newTarget Map", () => Object.getPrototypeOf(Reflect.construct(F as any, [], Map)) === Map.prototype);
t("new Proxy(1)", () => new Proxy(1 as any, {}));
t("Proxy()", () => (Proxy as any)({}, {}));
t("trap getPrototypeOf 1", () => Object.getPrototypeOf(new Proxy({}, { getPrototypeOf: () => 1 as any })));
t("trap ownKeys 1", () => Reflect.ownKeys(new Proxy({}, { ownKeys: () => 1 as any })));
t("trap ownKeys [1]", () => Reflect.ownKeys(new Proxy({}, { ownKeys: () => [1] as any })));
t("trap ownKeys dup", () => Reflect.ownKeys(new Proxy({}, { ownKeys: () => ["a", "a"] })));
t("trap construct 1", () => new (new Proxy(function () {} as any, { construct: () => 1 as any }))());
t("trap set false", () => { "use strict"; const p: any = new Proxy({}, { set: () => false }); p.x = 1; return p; });
t("trap delete false", () => { const p: any = new Proxy({}, { deleteProperty: () => false }); return Reflect.deleteProperty(p, "x"); });
t("handler getter throws", () => (new Proxy({}, { get get(): any { throw new Error("handler getter"); } }) as any).x);
t("Object.getPrototypeOf(null)", () => Object.getPrototypeOf(null));
t("Object.getOwnPropertyDescriptor(undefined)", () => Object.getOwnPropertyDescriptor(undefined, "a"));
console.log("end");
// Reflect.construct: a newTarget that is not a constructor is a catchable TypeError; a constructor newTarget gives the prototype
try { Reflect.construct(F, [], (() => 1) as any); console.log("no throw 1"); } catch (e) { console.log("caught 1", (e as Error).name); }
try { Reflect.construct(F, [], {} as any); console.log("no throw 2"); } catch (e) { console.log("caught 2", (e as Error).message); }
try { Reflect.construct(F, [], Math.max as any); console.log("no throw 3"); } catch (e) { console.log("caught 3", (e as Error).message); }
try { Reflect.construct((() => 1) as any, []); console.log("no throw 4"); } catch (e) { console.log("caught 4", (e as Error).name); }
const o: any = Reflect.construct(F, [], Map);
console.log(Object.getPrototypeOf(o) === Map.prototype, Object.getPrototypeOf(o) === F.prototype, o.x);
const o2: any = Reflect.construct(F, [], Array);
console.log(Object.getPrototypeOf(o2) === Array.prototype, Array.isArray(o2));
class C {}
const o3: any = Reflect.construct(F, [], C);
console.log(Object.getPrototypeOf(o3) === C.prototype);
