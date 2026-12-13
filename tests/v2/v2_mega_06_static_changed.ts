// Static methods the program reassigns, deletes and assigns with Object.assign (REPORT-v2mega round 2): the compiler sees
// those writes and takes none of the statics as fixed; the class escapes (thrown).
// statics the program changes (seen by the compiler: no pin)
class Reg { static make(v: number) { return { v }; } static name2() { return "Reg"; } static gone() { return 1; } }
const made: unknown[] = [];
for (let i = 0; i < 5; i++) made.push(Reg.make(i));
(Reg as any).make = (v: number) => ({ v: v * 10 });
for (let i = 0; i < 5; i++) made.push(Reg.make(i));
delete (Reg as any).gone;
Object.assign(Reg, { name2: () => "assigned" });
console.log(JSON.stringify(made), Reg.name2(), typeof (Reg as any).gone);
try { throw Reg; } catch (e) { console.log(typeof e, (e as typeof Reg).name2()); }
// a defining built-in or a computed-key delete reaches one class: only that class's statics lose the fact (per class)
class Kept { static f(o: { a: number }) { return o.a + 1; } }
class Redef { static f() { return "orig"; } static g() { return "g"; } }
const keys = ["g", "f"];
Object.defineProperty(Redef, keys[1], { value: () => "redefined", writable: true, configurable: true });
delete (Redef as any)[keys[0]];
const thrown: unknown[] = [];
try { throw Kept; } catch (e) { thrown.push(e); }
try { throw Redef; } catch (e) { thrown.push(e); }
let sum = 0;
for (let i = 0; i < 100; i++) sum += Kept.f({ a: i });
console.log(sum, Redef.f(), typeof (Redef as any).g, thrown.length);
