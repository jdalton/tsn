// Shaped dictionaries (hidden classes, docs/REPORT-dynrep.md): JSON.parse objects and dictionary literals share shapes; every
// operation must behave like the plain dictionary (insertion order, delete, re-add, index keys first, many keys, many shapes).
const recs: any = JSON.parse('[{"id":1,"name":"a","tags":["x","y"]},{"id":2,"name":"b","tags":[]},{"name":"c","id":3},{"id":4,"name":"d","extra":true}]');
for (const r of recs) console.log(Object.keys(r).join(","), r.id, r.name, JSON.stringify(r));
// delete then re-add goes last
const r0 = recs[0];
delete r0.name;
console.log(Object.keys(r0).join(","), JSON.stringify(r0));
r0.name = "again";
console.log(Object.keys(r0).join(","), JSON.stringify(r0));
// the other objects of the same shape are untouched
console.log(JSON.stringify(recs[1]), recs[1].name);
// index-like keys come first in Object.keys / for-in / JSON.stringify
const o: any = JSON.parse('{"b":1,"2":2,"a":3,"1":4,"10":5}');
const ks: string[] = []; for (const k in o) ks.push(k);
console.log(Object.keys(o).join(","), ks.join(","), JSON.stringify(o), JSON.stringify(Object.values(o)));
// adding keys one by one to a literal; overwrite keeps position
const d: Record<string, any> = { x: 1, y: 2 };
d.z = 3; d.x = 10; d["w"] = 4;
console.log(JSON.stringify(d), Object.entries(d).map(([k, v]) => k + "=" + v).join(" "));
// spread and Object.assign copy in order
const e: any = { ...d, y: 20, q: 5 };
console.log(JSON.stringify(e), JSON.stringify(Object.assign({}, recs[3], { id: 40 })));
// more keys than a shape holds: falls back, same results
const big: Record<string, number> = {};
for (let i = 0; i < 100; i++) big["k" + (i * 7919 % 101)] = i;
let s = 0; for (const k in big) s += big[k] * k.length;
console.log(Object.keys(big).length, Object.keys(big).slice(0, 5).join(","), Object.keys(big).slice(-3).join(","), s, big.k0, big.k7919, "k1" in big);
// many distinct shapes (keys from data)
const many: any[] = [];
for (let i = 0; i < 3000; i++) { const m: Record<string, number> = {}; m["a" + (i % 97)] = i; m["b" + (i % 89)] = -i; many.push(m); }
let t = 0; for (const m of many) for (const k of Object.keys(m)) t += m[k] * (k.charCodeAt(0) - 96);
console.log(t, JSON.stringify(many[2999]));
// in / hasOwnProperty / missing keys
const j: any = JSON.parse('{"p":1,"q":null}');
console.log("p" in j, "q" in j, "r" in j, j.r === undefined, Object.prototype.hasOwnProperty.call(j, "q"), j.q === null);
// clear-like: delete everything then add
const c: any = JSON.parse('{"u":1,"v":2}');
delete c.u; delete c.v; c.v = 3; c.u = 4;
console.log(JSON.stringify(c));
// duplicate keys in JSON: last wins, first position
console.log(JSON.stringify(JSON.parse('{"a":1,"b":2,"a":3}')));
