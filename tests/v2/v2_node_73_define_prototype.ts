// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
const t = (name: string, f: () => unknown): void => { try { console.log(name, f()); } catch (e: any) { console.log(name, e.name, e.message); } };
const show = (d: PropertyDescriptor | undefined): string => d === undefined ? "none" : JSON.stringify({ ...d, value: typeof d.value });
const def = (o: any, k: string, d: PropertyDescriptor): string => { Object.defineProperty(o, k, d); return show(Object.getOwnPropertyDescriptor(o, k)); };
class A { m() { return 1; } static s = 2; }
class B extends A {}
t("class", () => def(A, "prototype", { writable: false }));
t("class same", () => def(A, "prototype", { value: A.prototype }));
t("class derived", () => def(B, "prototype", { writable: false, enumerable: false, configurable: false }));
t("class other", () => def(A, "prototype", { value: {} }));
t("class writable", () => def(A, "prototype", { writable: true }));
t("class enumerable", () => def(A, "prototype", { enumerable: true }));
t("class getter", () => def(A, "prototype", { get() { return 1; } } as any));
t("class delete", () => Reflect.deleteProperty(A, "prototype"));
function F(this: any) {}
t("function", () => def(F, "prototype", { writable: false }));
t("function again", () => def(F, "prototype", { writable: false }));
t("function value", () => def(F, "prototype", { value: 1 }));
function G(this: any) {}
t("function value 1", () => def(G, "prototype", { value: { x: 1 } }));
t("made", () => new (G as any)().x);
t("function value 2", () => def(G, "prototype", { value: { y: 2 }, writable: false }));
t("made", () => new (G as any)().y);
t("function value 3", () => def(G, "prototype", { value: { z: 2 } }));
t("function configurable", () => def(G, "prototype", { configurable: true }));
const arrow = (): number => 1;
t("arrow", () => def(arrow, "prototype", { value: 5 }));
t("arrow again", () => def(arrow, "prototype", { value: 6 }));
const obj = { method() {} };
t("method", () => def(obj.method, "prototype", { value: 5, configurable: true }));
t("method again", () => def(obj.method, "prototype", { value: 6 }));
t("bound", () => def(F.bind(null), "prototype", { value: 1 }));
t("bound none", () => [F.bind(null).prototype, Object.hasOwn(F.bind(null), "prototype"), new (G.bind(null) as any)() instanceof (G as any)].join());
// the class helpers of compilers
const _createClass = (C: any, protoProps: any): any => { for (const p of protoProps) Object.defineProperty(C.prototype, p.key, { ...p, configurable: true, writable: true, enumerable: false }); Object.defineProperty(C, "prototype", { writable: false }); return C; };
const P: any = _createClass(function P(this: any) {}, [{ key: "hello", value: function () { return "hello"; } }]);
t("helper", () => new P().hello());
const anon = class {};
t("anonymous", () => def(anon, "prototype", { value: anon.prototype, writable: false, enumerable: false, configurable: false }));
t("Reflect", () => [Reflect.defineProperty(A, "prototype", { writable: false }), Reflect.defineProperty(A, "prototype", { value: 1 })].join());
t("defineProperties", () => { Object.defineProperties(anon, { prototype: { writable: false }, extra: { value: 1 } }); return show(Object.getOwnPropertyDescriptor(anon, "prototype")); });
t("builtin", () => def(Map, "prototype", { writable: false }));
t("name", () => def(A, "name", { value: "Z" }) + A.name);
