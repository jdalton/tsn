// Inline caches of dynamic property reads (docs/REPORT-dynrep.md): one site seeing many shapes, computed keys walking objects,
// shapes changing under the cache (delete, added keys), long keys and keys whose hashes may collide.
const objs: any[] = JSON.parse('[{"kind":"a","v":1},{"v":2,"kind":"b"},{"x":0,"kind":"c","v":3},{"kind":"d"},{"kind":"e","v":5,"w":6},{"w":1,"v":7,"kind":"f"},{"v":8}]');
function kindOf(o: any): string { return String(o.kind) + ":" + String(o.v); }
let out: string[] = [];
for (let r = 0; r < 3; r++) for (const o of objs) out.push(kindOf(o));
console.log(out.join(" "));
// computed keys over the same object (position predictor) and over different objects
function sumKeys(o: any): number { let s = 0; for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === "number") s += v; } return s; }
console.log(objs.map(sumKeys).join(","));
const keys = ["v", "kind", "w", "x", "missing"];
const got: string[] = [];
for (const o of objs) for (const k of keys) got.push(String(o[k]));
console.log(got.join(","));
// the cached shape's object changes: delete moves it to the plain layout, a new key gives a new shape
const p: any = JSON.parse('{"kind":"z","v":9}');
console.log(kindOf(p), kindOf(p));
delete p.kind;
console.log(kindOf(p));
p.kind = "zz";
console.log(kindOf(p), Object.keys(p).join(","));
// long keys
const L: any = JSON.parse('{"a_very_long_property_name_1":1,"a_very_long_property_name_2":2}');
function long1(o: any) { return o.a_very_long_property_name_1 + o.a_very_long_property_name_2 * 10; }
console.log(long1(L), long1({ a_very_long_property_name_2: 5, a_very_long_property_name_1: 7 }));
// dictionary literal objects passing through one reader
const lits: any[] = [{ kind: "l1", v: 1 }, { v: 2, kind: "l2" }, { kind: "l3" }];
console.log(lits.map(kindOf).join(" "), lits.map(kindOf).join(" "));
