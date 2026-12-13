export {};
// Round 4: the prototype-chain inline cache of direct method calls (OOp::GetM, rt/tsn2_opt.h tsn2p_getm). The cache
// keys on the receiver's hidden class and tsn2_proto_epoch; the holder may be the receiver, its prototype or further up.
// Edges: methods of a grandparent class, many methods (prototype keys in the overflow array), a prototype changed between
// calls (new key, delete, setPrototypeOf, a method replaced), own properties shadowing methods, Object.create chains,
// and receivers of several classes through one call site.
class A {
  v: number;
  constructor(v: number) {
    this.v = v;
  }
  get1(): number {
    return this.v + 1;
  }
  m0(): number { return 0; }
  m1(): number { return 1; }
  m2(): number { return 2; }
  m3(): number { return 3; }
  m4(): number { return 4; }
  m5(): number { return 5; }
  m6(): number { return 6; }
  m7(): number { return 7; }
  m8(): number { return 8; }
  m9(): number { return 9; }
  last(): number {
    return this.v * 100;
  }
}
class B extends A {
  own(): number {
    return this.get1() * 2;
  }
}
class C extends B {}

let s = 0;
const a = new A(1);
const c = new C(3);
for (let i = 0; i < 100; i++) s += a.get1() + a.last() + a.m9();
console.log("A", s);
s = 0;
for (let i = 0; i < 100; i++) s += c.get1() + c.last() + c.own();
console.log("C", s);

// one site, receivers of several classes
const xs: A[] = [new A(1), new B(2), new C(3), new A(4)];
s = 0;
for (let r = 0; r < 10; r++) for (let i = 0; i < xs.length; i++) s += xs[i].get1() + xs[i].last();
console.log("mixed", s);

// the prototype changes between calls: the epoch invalidates the cache
function callLast(o: A): number {
  return o.last();
}
console.log("before", callLast(c), callLast(c));
(B.prototype as any).last = function (this: A) {
  return -this.v;
};
console.log("shadowed in B", callLast(c), callLast(a));
delete (B.prototype as any).last;
console.log("deleted", callLast(c), callLast(a));
(A.prototype as any).last = function () {
  return 42;
};
console.log("replaced in A", callLast(c), callLast(a));
Object.setPrototypeOf(C.prototype, A.prototype);
console.log("setPrototypeOf", callLast(c), (c as any).own === undefined);

// own property shadowing a method
const d = new A(5);
console.log("own before", callLast(d));
(d as any).last = () => 7;
console.log("own after", callLast(d), callLast(a));

// a getter on the prototype
class G {
  k = 2;
  get m(): () => number {
    return () => this.k * 10;
  }
  call(): number {
    return this.m();
  }
}
const g = new G();
console.log("getter", g.call(), g.call());

// Object.create chains
const base = { hi(this: { n: number }) { return "hi" + this.n; } };
const mid = Object.create(base);
const o1 = Object.create(mid);
o1.n = 1;
console.log("create", o1.hi(), o1.hi());
base.hi = function (this: { n: number }) { return "HI" + this.n; };
console.log("create after", o1.hi());

// generic method calls through the cache (OOp::CallM): receivers whose method is not proven
function callAny(o: any, k: number): any {
  return o.run(k);
}
class R1 { run(k: number) { return "r1:" + k; } }
class R2 extends R1 { run(k: number) { return "r2:" + super.run(k); } }
const rs: any[] = [new R1(), new R2(), { run: (k: number) => "lit:" + k }, new R2(), new R1()];
const outs: string[] = [];
for (let i = 0; i < rs.length * 2; i++) outs.push(callAny(rs[i % rs.length], i));
console.log("callm", outs.join(" "));
for (const bad of [{ run: 5 }, { get run() { return undefined; } }, undefined, null, 3]) {
  try {
    console.log("callm bad", callAny(bad, 1));
  } catch (e) {
    console.log("callm error", (e as Error).constructor.name, (e as Error).message);
  }
}
const gm = { get run() { return (k: number) => "getter:" + k; } };
console.log("callm getter", callAny(gm, 2), callAny(gm, 3));
console.log("callm num", (5 as any).toFixed(2), ("ab" as any).toUpperCase());
