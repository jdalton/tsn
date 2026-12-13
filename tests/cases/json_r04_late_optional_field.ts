// Was refused (TSN2013, late optional fields); now runs: late optional keys are recorded per object (w-m3c, codegen/latekey.rs);
// An optional field not written at creation is assigned later: in Node it ends up last ({"x":1,"z":3,"y":2}), different from the declaration order.
interface P { x: number; y?: number; z?: number }
const a: P = { x: 1 };
a.z = 3;
a.y = 2;
console.log(JSON.stringify(a));
