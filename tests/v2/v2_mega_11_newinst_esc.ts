// `new C()` of a class whose class / prototype escaped (predict_class.rs new_inst_g, rt/tsn2_opt.h tsn2p_new_inst_g):
// the instance gets the init-prefix keys in place only while no prototype of the chain has one of them; an accessor or a
// read-only key added later by code the compiler does not follow (a setter, a new prototype, Object.prototype) is honored.
// (Only a site in a loop gets it: code size, pi .text.)
class P { declare a: any; declare b: any; constructor(a: any, b: any) { this.a = a; this.b = b; } }
function sum(o: any) { return o.a + o.b; }
class Q { declare x: any; constructor(x: any) { this.x = x; } }
// the classes reach this code only through a throw: the compiler does not know which class it changes
function unknown(c: any, how: string) {
  let C: any;
  try { throw c; } catch (e) { C = e; }
  if (how === "setter") Object.defineProperty(C.prototype, "b", { set(this: any, v: any) { this._b = v * 10; }, get(this: any) { return this._b; }, configurable: true });
  if (how === "ro") Object.defineProperty(C.prototype, "x", { value: 99, writable: false, configurable: true });
  if (how === "proto") { delete C.prototype.x; Object.setPrototypeOf(C.prototype, { set x(v: any) { (this as any).y = "via " + v; } }); }
  if (how === "objproto") Object.defineProperty(Object.prototype, "a", { set(this: any, v: any) { this.z = v; }, configurable: true });
  if (how === "undo") { delete C.prototype.b; delete (Object.prototype as any).a; }
}
function make(n: number) { let s = 0; for (let i = 0; i < n; i++) s += sum(new P(i, 1)); return s; }
function mkq(v: any) { let q: any; for (let i = 0; i < 2; i++) q = new Q(v);   // (in a loop: worth the guarded NewInst)
  return [Object.keys(q).join(","), q.x, q.y].join("|"); }
console.log(make(100), mkq(1));
unknown(P, "setter");
const p: any = new P(2, 3);
console.log(Object.keys(p).join(","), p.b, p._b, make(10));
unknown(Q, "ro");
try { console.log(mkq(5)); } catch (e) { console.log("threw", e instanceof TypeError); }
unknown(Q, "proto");
console.log(mkq(7));
unknown(P, "objproto");
const p2: any = new P(4, 5);
console.log(Object.keys(p2).join(","), p2.a, p2.z, p2.b);
unknown(P, "undo");
console.log(make(10), Object.keys(new P(1, 2)).join(","));
