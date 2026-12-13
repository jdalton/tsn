// tsn-opt: -seal,-pin
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// (this test replaces built-ins in ways the solve cannot follow: pinned, they would stop the program; src/pins.rs)
// Closed world, the built-in global objects' own keys (predict_inh.rs `gval_write`, INH_GOBJ_BIT / INH_G_BIT / INH_GALL):
// a computed-key write to a global read by name changes that object only; one returned as a value may be any unknown
// receiver afterwards; a method of one called by name is the built-in (no definer leaked to an unknown value is it).
function pick(n: string): any {
  switch (n) {
    case "M": return Math;
    case "J": return JSON;
    default: return Object;
  }
}
const keys = ["floor", "ceil", "stringify"];
let k = keys[Date.now() > 0 ? 0 : 1];
console.log(Math.floor(2.5), Math.ceil(2.5), JSON.stringify({ a: 1 }));
// through a value: Math.floor replaced by a computed key on an unknown receiver
const t: any = pick(k.length > 3 ? "M" : "J");
t[k] = (x: number) => x * 10;
console.log(Math.floor(2.5));
// a global read by name, computed key: Math.ceil replaced
k = keys[Date.now() > 0 ? 1 : 0];
(Math as any)[k] = (x: number) => x + 100;
console.log(Math.ceil(2.5));
// a computed method call on a global by name
const lv = ["log", "error"][Date.now() > 0 ? 0 : 1];
(console as any)[lv]("via", lv);
// an escaped receiver written with a constant key, then a call by name
const sinks: any[] = [{}, JSON];
for (const s of sinks) s.stringify = () => "replaced";
console.log(JSON.stringify({ b: 2 }), Object.keys({ c: 3 }).join());
class E extends TypeError {}
console.log(new E("m") instanceof TypeError, String(new E("x")).length);
