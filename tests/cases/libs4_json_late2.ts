// Was refused (TSN2013, late optional fields); now runs: late optional keys are recorded per object (w-m3c, codegen/latekey.rs);
interface U { a?: string; b?: string; c: string; }
function f(): U { return { c: "1" }; }
function g(): U { return { c: "1", b: "x", a: "y" }; }
const u = f(); u.b = "2"; u.a = "3";
console.log(JSON.stringify(u), JSON.stringify(g()));
