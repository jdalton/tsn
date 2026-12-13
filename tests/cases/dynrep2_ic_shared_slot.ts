// Inline caches whose slot is shared by several keys (docs/REPORT-dynrep2.md): a small helper reading o[k] may be inlined by the C
// compiler into callers that pass different literal keys, so one cache slot sees keys "a", "b", "c" on the same shape in turn. The
// cache keeps the key it was filled for; a hit must need the same shape and the same key.
function get(o: any, k: string): any { return o[k]; }
function getA(o: any) { return get(o, "a"); }
function getB(o: any) { return get(o, "b"); }
function getC(o: any) { return get(o, "c"); }
const xs: any[] = JSON.parse('[{"a":1,"b":2,"c":3},{"a":4,"b":5,"c":6},{"c":9,"b":8,"a":7}]');
const out: string[] = [];
for (let r = 0; r < 3; r++) for (const o of xs) out.push(`${getA(o)}${getB(o)}${getC(o)}${getB(o)}${getA(o)}`);
console.log(out.join(" "));
// short keys that differ only in length / in their last byte, and the empty key
const y: any = JSON.parse('{"":0,"k":1,"kk":2,"k1":3,"k2":4,"abcdefghijkl":5,"abcdefghijkm":6,"abcdefghijklm":7}');
const ks = ["", "k", "kk", "k1", "k2", "abcdefghijkl", "abcdefghijkm", "abcdefghijklm", "none"];
const got: string[] = [];
for (let r = 0; r < 2; r++) for (const k of ks) got.push(String(get(y, k)));
console.log(got.join(","));
console.log(y[""], y.k, y.kk, y.k1, y.k2, y.abcdefghijkl, y.abcdefghijkm, y.abcdefghijklm, y.none);
