// `for (k in o) … o[k]`: reads of the loop's own object at its current key while the body deletes or adds keys, changes
// values, reassigns k, reads another object, an accessor, a key the object inherits, an object with many keys (slots out of
// line), nested loops over the same object. (A direct read of the slot the loop is at was tried and not kept: REPORT-v2slot R17.)
function show(label: string, o: any): void {
  const out: string[] = [];
  for (const k in o) out.push(k + "=" + String(o[k]));
  console.log(label, out.join(" "));
}

const a: any = { x: 1, y: 2, z: 3 };
show("plain", a);

// the body changes a later value before it is read
const b: any = { p: 1, q: 2, r: 3 };
const seenB: string[] = [];
for (const k in b) {
  if (k === "p") b.r = 30;
  seenB.push(k + ":" + b[k]);
}
console.log("later value", seenB.join(" "));

// deleting a key not reached yet (it is skipped), deleting the current one (reads undefined)
const c: any = { a: 1, b: 2, c: 3, d: 4 };
const seenC: string[] = [];
for (const k in c) {
  if (k === "a") delete c.c;
  if (k === "b") delete c.b;
  seenC.push(k + ":" + c[k]);
}
console.log("deletes", seenC.join(" "));

// adding keys while iterating (not visited), then the class differs from the loop's
const d: any = { m: 1, n: 2 };
const seenD: string[] = [];
for (const k in d) {
  d["extra" + k] = k;
  seenD.push(k + ":" + d[k]);
}
console.log("adds", seenD.join(" "), Object.keys(d).length);

// k reassigned in the body
const e: any = { u: 10, v: 20, w: 30 };
const seenE: string[] = [];
for (let k in e) {
  const before = e[k];
  if (k === "u") k = "w";
  seenE.push(before + "/" + e[k]);
}
console.log("reassigned", seenE.join(" "));

// another object with the same keys
const f1: any = { i: 1, j: 2 };
const f2: any = { j: 200, i: 100 };
const seenF: string[] = [];
for (const k in f1) seenF.push(k + ":" + f1[k] + "," + f2[k]);
console.log("other", seenF.join(" "));

// a getter among the keys
let calls = 0;
const g: any = { s: 1, get t() { calls++; return 42; }, u: 3 };
const seenG: string[] = [];
for (const k in g) seenG.push(k + ":" + g[k]);
console.log("getter", seenG.join(" "), calls);

// inherited enumerable keys
const proto: any = { inh: "p" };
const h: any = Object.create(proto);
h.own = "o";
show("inherited", h);

// many keys: slots out of line
const big: any = {};
for (let i = 0; i < 40; i++) big["k" + i] = i * i;
let sum = 0;
for (const k in big) sum += big[k];
console.log("big", sum);

// nested loops over the same object
const n: any = { x: 1, y: 2 };
const pairs: string[] = [];
for (const k1 in n) for (const k2 in n) pairs.push(k1 + k2 + "=" + (n[k1] * 10 + n[k2]));
console.log("nested", pairs.join(" "));

// a value written through the loop's key
const w: any = { a: 1, b: 2, c: 3 };
for (const k in w) w[k] = w[k] * 2;
show("written", w);

// index-like keys come first and are strings
const idx: any = { b: "B", 2: "two", a: "A", 1: "one" };
show("indices", idx);

// the object is replaced while the loop goes on over the old one
let r: any = { p: 1, q: 2 };
const seenR: string[] = [];
for (const k in r) {
  seenR.push(k + ":" + r[k]);
  r = { p: 100, q: 200 };
}
console.log("replaced", seenR.join(" "));

// copy idiom, many objects of one shape
const copies: any[] = [];
for (let i = 0; i < 1000; i++) {
  const src: any = { id: i, name: "n" + i, ok: i % 2 === 0 };
  const dst: any = {};
  for (const k in src) dst[k] = src[k];
  copies.push(dst);
}
console.log("copies", copies.length, JSON.stringify(copies[7]), JSON.stringify(copies[998]));

// frozen object: reads only
const fr = Object.freeze({ fa: 1, fb: 2 });
show("frozen", fr);

// a non-enumerable key between enumerable ones
const ne: any = { first: 1 };
Object.defineProperty(ne, "hidden", { value: 2, enumerable: false });
ne.last = 3;
show("nonenum", ne);
