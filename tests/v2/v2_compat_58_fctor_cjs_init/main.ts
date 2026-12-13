// Constructor-function inline slot proofs + `fctor_cap` expansion + closed-fctor `instanceof` narrowing + CommonJS
// fresh entry-prefix `this && this.__importDefault` folding across barrel re-exports.
// @ts-ignore
import pkg from "cjsuint";

const h = new pkg.Hasher();
console.log("mixNum", h.mix(0x1111, 0x2222));
const s = h.makeSeed(0x00010002, 0x00030004);
console.log("mixSeed", h.mix(0x0005, s));

// Overflow truncation (> 4 init fields via helper + extra field added after construction):
function Wide(this: any, a?: number, b?: number) {
  if (!(this instanceof Wide)) return new (Wide as any)(a, b);
  initWide.call(this, a ?? 1, b ?? 2);
}
function initWide(this: any, a: number, b: number) {
  this.k0 = a;
  this.k1 = b;
  this.k2 = a + b;
  this.k3 = a * 2;
  this.k4 = b * 2;
  this.k5 = [a, b];
}
(Wide as any).prototype.attachExtra = function (this: any, x: number) {
  this.extra = x;
  return this.k0 + this.k1 + this.k2 + this.k3 + this.k4 + this.k5[0] + this.k5[1] + this.extra;
};
const w1 = (Wide as any)(3, 4);
console.log("wide", w1.attachExtra(10));

// ES5 prototype sharing (`__.prototype = Base.prototype`) must NOT unsoundly narrow a Sub instance to Base's instance layout:
function Base(this: any, x: number) {
  this.bx = x;
}
(Base as any).prototype.describe = function (this: any) {
  return "base:" + this.bx + ":" + (this.sy ?? "none");
};
function Sub(this: any, y: string) {
  this.bx = 10;
  this.sy = y;
}
function Dunder(this: any) {
  this.constructor = Sub;
}
Dunder.prototype = Base.prototype;
Sub.prototype = new (Dunder as any)();

function checkShared(v: any) {
  if (v instanceof Base) {
    return (v as any).describe();
  }
  return "not-base";
}
console.log("sharedSub", checkShared(new (Sub as any)("subval")));
console.log("sharedBase", checkShared(new (Base as any)(7)));
console.log("sharedPrim", checkShared(42));

// Custom Symbol.hasInstance still runs (both own and via inline __proto__)
const Even = {
  [Symbol.hasInstance](x: any) {
    return typeof x === "number" && x % 2 === 0;
  },
};
console.log("hasInst", (8 as any) instanceof (Even as any), (7 as any) instanceof (Even as any));
const ProtoEven = { __proto__: Even } as any;
console.log("protoHasInst", (8 as any) instanceof ProtoEven, (7 as any) instanceof ProtoEven);

// Guaranteed non-callable instanceof RHS (primitive / plain object) throws TypeError cleanly inside try/catch:
try {
  if ((1 as any) instanceof (undefined as any)) console.log("unreachable-undef");
} catch (e: any) {
  console.log("throwUndef", e instanceof TypeError);
}
try {
  if ((1 as any) instanceof ({} as any)) console.log("unreachable-obj");
} catch (e: any) {
  console.log("throwObj", e instanceof TypeError);
}
