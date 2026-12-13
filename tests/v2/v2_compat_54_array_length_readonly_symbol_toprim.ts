// core-js's feature tests (babel runtime-corejs3: xregexp): Symbol.prototype[@@toPrimitive] exists, and an array whose
// length was made read-only with Object.defineProperty(a, "length", { writable: false }) refuses what changes the length
// (TypeError with V8's text) while its elements stay writable.
const sym = Symbol("s");
const tp = (Symbol.prototype as any)[Symbol.toPrimitive];
console.log(typeof tp, tp.name, tp.call(sym) === sym, Object(sym)[Symbol.toPrimitive]() === sym);
const dd = Object.getOwnPropertyDescriptor(Symbol.prototype, Symbol.toPrimitive)!;
console.log(dd.writable, dd.enumerable, dd.configurable);
try { tp.call(1); } catch (e: any) { console.log(e.constructor.name); }
function t(name: string, f: () => unknown) { try { console.log(name, "ok", String(f())); } catch (e: any) { console.log(name, e.constructor.name, e.message); } }
const a: number[] = [1, 2, 3];
console.log(Object.defineProperty(a, "length", { writable: false }) === a);
const d = Object.getOwnPropertyDescriptor(a, "length")!;
console.log(d.value, d.writable, d.enumerable, d.configurable);
t("push()", () => a.push());
t("push(4)", () => a.push(4));
t("pop", () => a.pop());
t("shift", () => a.shift());
t("unshift(0)", () => a.unshift(0));
t("unshift()", () => a.unshift());
t("splice del", () => a.splice(0, 1));
t("splice same", () => a.splice(0, 1, 9));
t("length=3", () => { a.length = 3; return a.length; });
t("length=1", () => { a.length = 1; return a.length; });
t("a[3]=1", () => { a[3] = 1; return a.length; });
t("a[1]=7", () => { a[1] = 7; return a.join(); });
t("reverse", () => a.reverse().join());
t("sort", () => a.sort((x, y) => y - x).join());
t("fill", () => a.fill(5).join());
t("redefine writable", () => Object.defineProperty(a, "length", { writable: true }));
t("redefine same", () => Object.defineProperty(a, "length", { writable: false }).length);
t("redefine value", () => Object.defineProperty(a, "length", { value: 2 }));
t("redefine value same", () => Object.defineProperty(a, "length", { value: 3 }).length);
t("frozen?", () => Object.isFrozen(a) + "," + Object.isSealed(a) + "," + Object.isExtensible(a));
t("json", () => JSON.stringify(a) + [...a].join() + a.map((x) => x * 2).join());
const b: number[] = [];
Object.defineProperty(b, "length", { writable: false });
t("empty push()", () => b.push());
t("empty push(1)", () => b.push(1));
t("empty b[0]=1", () => { b[0] = 1; return b.length; });
const c = [1, 2, 3, 4];
Object.defineProperty(c, "length", { value: 2, writable: false });
t("length by define", () => c.join() + "|" + c.length);
const e = [1, 2];
Object.defineProperty(e, "length", { value: 4 });
t("grow by define", () => e.length + "," + (2 in e));
t("bad length", () => Object.defineProperty([], "length", { value: -1 }));
t("accessor length", () => Object.defineProperty([], "length", { get() { return 1; } }));
t("define past lenro", () => Object.defineProperty(a, "5", { value: 1, writable: true, enumerable: true, configurable: true }));
t("reflect define past lenro", () => Reflect.defineProperty(a, "5", { value: 1, writable: true, enumerable: true, configurable: true }) + "," + a.length);
export {};
