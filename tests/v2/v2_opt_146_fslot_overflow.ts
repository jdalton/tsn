// Constructor-function proven inline slots (predict_class.rs finst_keys_proven_) when extra properties added after
// construction overflow the inline capacity: slot cap-1 holds the overflow pointer and key cap-1 moves to ovf[0], while
// slots 0..cap-2 stay inline. Regression from bench/train/planck (Simplex2: 4 init keys + m_count added later).

// Case 1: 4 init keys (cap = 4) + 5th key added in a method (planck Simplex2 pattern)
function Simplex4(this: any) {
  this.v1 = { idx: 1 };
  this.v2 = { idx: 2 };
  this.v3 = { idx: 3 };
  this.v = [this.v1, this.v2, this.v3];
}
(Simplex4 as any).prototype.read = function (this: any) {
  this.count = 0;
  this.v[0].idx += 10;
  return this.v1.idx + this.v2.idx + this.v3.idx + this.v[0].idx + this.v[2].idx + this.count;
};
(Simplex4 as any).prototype.swap = function (this: any) {
  this.v = [this.v3, this.v2, this.v1];
  return this.v[0].idx;
};

// Case 2: 6 init keys (cap = 6) + 7th key added later -> slot 5 moves to ovf[0]
function Six(this: any, base: number) {
  this.a = base + 1;
  this.b = base + 2;
  this.c = base + 3;
  this.d = base + 4;
  this.e = base + 5;
  this.f = [base + 6, base + 7];
}
(Six as any).prototype.grow = function (this: any) {
  this.extra = 99;
  this.f[0] += 100;
  return this.a + this.b + this.c + this.d + this.e + this.f[0] + this.f[1] + this.extra;
};

// Case 3: 4 init keys with NO extra keys (slot 3 stays inline)
function Exact4(this: any, n: number) {
  this.a = n;
  this.b = n + 1;
  this.c = n + 2;
  this.d = [n + 3];
}
(Exact4 as any).prototype.sum = function (this: any) {
  return this.a + this.b + this.c + this.d[0];
};

// Case 4: 4 init keys + 5th key added via Object.defineProperty
function DefProp4(this: any) {
  this.a = 1;
  this.b = 2;
  this.c = 3;
  this.d = [7, 8];
}
(DefProp4 as any).prototype.check = function (this: any) {
  Object.defineProperty(this, "e", { value: 9, writable: true, enumerable: true, configurable: true });
  return this.a + this.b + this.c + this.d[0] + this.d[1] + this.e;
};

const s = new (Simplex4 as any)();
console.log("s4", s.read(), s.swap());
const s6 = new (Six as any)(10);
console.log("s6", s6.grow());
const e4 = new (Exact4 as any)(5);
console.log("e4", e4.sum());
const dp4 = new (DefProp4 as any)();
console.log("dp4", dp4.check());
