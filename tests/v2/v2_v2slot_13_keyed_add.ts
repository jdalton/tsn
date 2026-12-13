// `dst[key] = v` with string keys on plain objects (rt/tsn2_obj.h tsn2_set_elem's set-cache entry, tsn2_setcache.h's
// append to an object already in the overflow layout): an empty literal filled past its inline slots, past the overflow
// array's first size, many objects of one key sequence, overwrites, index-like keys, non-extensible / sealed / frozen
// objects, a setter or a read-only key on the prototype added later, a dictionary-sized object.
"use strict";
const keys: string[] = [];
for (let i = 0; i < 20; i++) keys.push("key" + i);

function fill(n: number): any {
  const o: any = {};
  for (let i = 0; i < n; i++) o[keys[i]] = i;
  return o;
}
for (const n of [3, 4, 5, 7, 8, 9, 12, 16, 20]) {
  const o = fill(n);
  let s = 0;
  for (const k in o) s += o[k];
  console.log(n, Object.keys(o).length, s, o.key0, o[keys[n - 1]]);
}

// many objects of one key sequence (the cache's entries are hit), each read back by name and by key
let total = 0;
for (let r = 0; r < 2000; r++) {
  const o: any = {};
  for (let i = 0; i < 9; i++) o[keys[i]] = r + i;
  total += o.key8 + o[keys[5]] + Object.keys(o).length;
}
console.log("many", total);

// overwrite after the adds
const w = fill(10);
for (let i = 0; i < 10; i++) w[keys[i]] = -i;
console.log("overwrite", JSON.stringify(w));

// index-like keys mixed in: they enumerate first
const ix: any = {};
for (const k of ["b", "2", "a", "10", "c", "1", "d", "e"]) ix[k] = k.toUpperCase();
console.log("index", Object.keys(ix).join(","));

// non-extensible, sealed, frozen: adds throw in strict code, existing keys per their attributes
for (const how of ["preventExtensions", "seal", "freeze"]) {
  const o = fill(6);
  (Object as any)[how](o);
  try { o[keys[10]] = 1; console.log(how, "added?", keys[10] in o); } catch (e) { console.log(how, "add throws", (e as Error).constructor.name); }
  try { o[keys[2]] = 99; console.log(how, "write", o.key2); } catch (e) { console.log(how, "write throws", (e as Error).constructor.name); }
}

// a setter on the prototype appears after the cache has entries for that key
const proto: any = {};
function mk(): any { const o = Object.create(proto); for (let i = 0; i < 7; i++) o[keys[i]] = i; return o; }
console.log("before", JSON.stringify(mk()));
let seen = 0;
Object.defineProperty(proto, "key6", { set(v: number) { seen += v; }, get() { return "from-proto"; }, configurable: true });
const m = mk();
console.log("after", m.key6, seen, Object.keys(m).length);
Object.defineProperty(proto, "key5", { value: "ro", writable: false, configurable: true });
try { mk(); console.log("ro: no throw"); } catch (e) { console.log("ro throws", (e as Error).constructor.name); }

// a big object (many keys, may become a dictionary)
const big: any = {};
for (let i = 0; i < 300; i++) big["p" + i] = i;
for (let i = 0; i < 300; i += 3) delete big["p" + i];
for (let i = 0; i < 300; i++) big["p" + i] = i * 2;
let bs = 0;
for (const k in big) bs += big[k];
console.log("big", Object.keys(big).length, bs);

// keys made at run time (not literals of the program)
const dyn: any = {};
for (let i = 0; i < 12; i++) dyn[String.fromCharCode(97 + i) + "x"] = i;
console.log("dyn", JSON.stringify(dyn));
