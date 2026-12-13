export {};
// Object.keys / values / entries and for-in: order, what is left out, objects changed on the way
function walk(o: any): string {
  let s = "";
  for (const k in o) s += k + ",";
  return s;
}
function all(o: any): string { return Object.keys(o).join() + " | " + Object.values(o).join() + " | " + Object.entries(o).map((e) => e.join(":")).join(); }
const plain: any = { b: 1, a: 2, c: 3 };
console.log(walk(plain), all(plain));
const idx: any = { z: 1, 2: "two", 1: "one", "01": "x", a: 5 };
console.log(walk(idx), all(idx));
const hid: any = { a: 1, [Symbol("s")]: 2, b: 3 };
Object.defineProperty(hid, "no", { value: 9, enumerable: false });
console.log(walk(hid), all(hid));
class P { #x = 1; y = 2; get z(): number { return this.#x; } m(): number { return 3; } }
class Q extends P { w = 4; }
console.log(walk(new P()), all(new P()), walk(new Q()), all(new Q()));
console.log(walk({}), all({}), walk(Object.create(null)), walk(Object.assign(Object.create(null), { p: 1 })));
// inherited keys, shadowed keys
const base: any = { a: 1, b: 2 };
const der: any = Object.create(base);
der.c = 3; der.a = 4;
console.log(walk(der), all(der));
Object.defineProperty(der, "b", { value: 5, enumerable: false });
console.log(walk(der));
const der2 = Object.create(der);
console.log(walk(der2));
// deleted, added and redefined while walked
function changing(): string {
  const o: any = { a: 1, b: 2, c: 3, d: 4 };
  let s = "";
  for (const k in o) {
    s += k;
    if (k === "a") { delete o.b; o.e = 5; }
    if (k === "c") { delete o.d; o.d = 6; }
  }
  return s + " " + walk(o);
}
console.log(changing());
function nested(): string {
  const o: any = { a: 1, b: 2 };
  let s = "";
  for (const k in o) for (const j in o) s += k + j + " ";
  return s;
}
console.log(nested());
// an enumerable key on Object.prototype appears and goes again
(Object.prototype as any).extra = 1;
console.log(walk(plain), walk(new Q()), all(plain));
delete (Object.prototype as any).extra;
console.log(walk(plain));
// getters that change the object
const g: any = { get a() { delete this.b; this.n = 1; return "ga"; }, b: 2, get c() { Object.defineProperty(this, "d", { enumerable: false }); return "gc"; }, d: 4, e: 5 };
console.log(Object.entries(g).map((e) => e.join(":")).join(), "/", Object.keys(g).join());
const t: any = { a: 1, get b(): number { throw new Error("no b"); }, c: 3 };
try { Object.values(t); } catch (e) { console.log((e as Error).message, Object.keys(t).join()); }
// other kinds of objects
const arr: any = [7, , 8];
arr.name = "n";
console.log(walk(arr), all(arr), walk("hi"), all("hi"), walk(null), walk(undefined), walk(5));
const fn: any = function f(): void {};
fn.k = 1;
console.log(walk(fn), all(fn), walk(new Map([[1, 2]])), walk(new Error("x")), all(Object.freeze({ q: 1 })));
const prox = new Proxy({ a: 1, b: 2 }, { ownKeys: () => ["b", "a"] });
console.log(Object.keys(prox).join(), Object.entries({ ...plain, d: 4 }).length);
const keys = Object.keys(plain);
keys.push("own");
console.log(keys.join(), Object.keys(plain).join());
let big: any = {};
for (let i = 0; i < 60; i++) big["k" + i] = i;
let sum = 0;
for (const k in big) sum += big[k];
console.log(sum, Object.keys(big).length, Object.values(big).length);
