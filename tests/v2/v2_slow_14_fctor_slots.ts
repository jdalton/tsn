// Instances of constructor functions (`function F() { this.a = ...; this.b = ... }`, `new F`): the keys of the
// constructor's init prefix sit at inline slots 0..n-1 of every instance, so `this.a` in a method is a slot load (qr's
// BitMatrix.get). What must stay right: keys added later (past the inline slots), a prototype holding the same names, an
// argument check that throws, instances frozen, keys deleted, accessors on the prototype, a prototype replaced, a subclass
// whose constructor calls F, an instance used as another object's prototype.
export {};
function Mat(this: any, size: number) {
  if (!size || size < 1) throw new Error("size must be positive");
  this.size = size;
  this.data = new Uint8Array(size * size);
  this.res = new Uint8Array(size * size);
}
Mat.prototype.get = function (this: any, r: number, c: number) { return this.data[r * this.size + c]; };
Mat.prototype.set = function (this: any, r: number, c: number, v: number, res?: boolean) { const i = r * this.size + c; this.data[i] = v; if (res) this.res[i] = 1; };
Mat.prototype.data = "proto-data";
const M: any = Mat;
let sum = 0;
for (let n = 1; n < 30; n++) {
  const m = new M(n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) m.set(r, c, (r * 7 + c * 3) % 2, c == 0);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) sum += m.get(r, c) + m.res[r * n + c];
}
console.log(sum);
try { new M(0); } catch (e: any) { console.log("threw", e.message); }
// keys added after construction, many of them (the object grows past its inline slots)
const big = new M(3);
for (let i = 0; i < 40; i++) big["extra" + i] = i;
big.set(1, 1, 1);
console.log(big.get(1, 1), big.size, big.extra39, Object.keys(big).length);
// frozen: writes are refused (sloppy module code here is strict: they throw)
const fr = new M(2);
Object.freeze(fr);
try { fr.size = 9; } catch (e: any) { console.log("frozen write threw"); }
console.log(fr.size, fr.get(0, 0));
// a deleted key reads through the prototype
const del = new M(2);
delete del.data;
console.log(del.data, typeof del.size);
// an accessor on the prototype of another constructor: its prefix store runs the setter
function Acc(this: any, v: number) { this.v = v; this.w = v * 2; }
let setCalls = 0;
Object.defineProperty(Acc.prototype, "v", { set(this: any, x: number) { setCalls++; this._v = x; }, get(this: any) { return this._v + 100; }, configurable: true });
(Acc.prototype as any).sum = function (this: any) { return this.v + this.w; };
const A: any = Acc;
const as = [new A(1), new A(2), new A(3)];
console.log(as.map((a: any) => a.sum()).join(), setCalls);
// a prototype replaced after some instances were made
function Pt(this: any, x: number, y: number) { this.x = x; this.y = y; }
Pt.prototype.len = function (this: any) { return this.x + this.y; };
const P: any = Pt;
const p1 = new P(1, 2);
Pt.prototype = { len(this: any) { return this.x * this.y; } } as any;
const p2 = new P(3, 4);
console.log(p1.len(), p2.len(), p1 instanceof P, p2 instanceof P);
// a subclass whose constructor calls the function, and an instance as another object's prototype
function Base(this: any, a: number) { this.a = a; this.b = a + 1; }
Base.prototype.ab = function (this: any) { return this.a * 10 + this.b; };
class Sub extends (Base as any) { c: number; constructor() { super(5); this.c = 1; } }
const s = new Sub() as any;
const child = Object.create(new (Base as any)(7));
child.b = 100;
console.log(s.ab(), s.c, child.ab(), new (Base as any)(1).ab());
// a constructor nothing above touches (its slots are proven): methods, a loop, a write through the slot, an instance
// stored in an array and read back
function Vec(this: any, x: number, y: number) { this.x = x; this.y = y; }
Vec.prototype.dot = function (this: any, o: any) { return this.x * o.x + this.y * o.y; };
Vec.prototype.scale = function (this: any, k: number) { this.x *= k; this.y = this.y * k; return this; };
const V: any = Vec;
const vs: any[] = [];
for (let i = 0; i < 50; i++) vs.push(new V(i, i % 7));
let acc = 0;
for (let i = 1; i < vs.length; i++) acc += vs[i].dot(vs[i - 1].scale(0.5));
console.log(acc, vs[49].x, vs[3].y);
// read and written by a function of its own (not a method)
function area(v: any): number { return v.x * v.y; }
function grow(v: any): void { v.x = v.x + 1; }
let ar = 0;
for (let i = 0; i < vs.length; i++) { grow(vs[i]); ar += area(vs[i]); }
console.log(ar, vs[0].x);
function norm1(v: any): number { return Math.abs(v.x) + Math.abs(v.y); }
function swap(v: any): void { const t = v.x; v.x = v.y; v.y = t; }
let nn = 0;
for (let i = 0; i < 20; i++) { const w = new V(i, -i * 2); swap(w); nn += norm1(w) + w.x; }
console.log(nn);
