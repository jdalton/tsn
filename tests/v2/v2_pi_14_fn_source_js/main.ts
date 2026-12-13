export {};
// Function.prototype.toString of JavaScript functions: the exact source slice (docs/design-v2-ir.md §1.6)
import def, { plain, asyncFn, gen, arrow, asyncArrow, obj, Base, Derived, Expr, outer, noBody, same1, same2 } from "srcpkg";
const show = (f: unknown) => console.log(JSON.stringify(Function.prototype.toString.call(f)));
for (const f of [plain, def, asyncFn, gen, arrow, asyncArrow, Base, Base.make, Derived, Expr, outer, outer(), noBody]) show(f);
const d = (o: object, k: string) => Object.getOwnPropertyDescriptor(o, k)!;
show(obj.method); show(d(obj, "prop").get); show(d(obj, "prop").set); show(obj.agen); show(obj.computed); show(obj.fnProp);
show(d(Base.prototype, "value").get); show(Base.prototype.run);
show(new Expr().m);
// bound functions and callable proxies: the native form; String(f) is the same text
show(plain.bind(null)); show(new Proxy(plain, {})); console.log(String(plain) === plain.toString());
try { Function.prototype.toString.call({}); } catch (e) { console.log((e as Error).constructor.name, (e as Error).message); }
show(same1); show(same2); console.log(same1 === same2, same1(1) + same2(2));
