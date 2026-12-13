// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// Keys a program gives Object.prototype reach every object: a read of a key an object literal / class instance lacks is
// not `undefined` once the program may have written that key there (predict.rs `inherited_obj`, NK::Inh).

// 1. a data property written through Object.prototype: the function read from a literal that lacks the key is called with
//    the literal, which must count as escaped (its field may change kind)
(Object.prototype as any).hook = function (r: any) {
  r.a = "changed";
};
const rec = { a: 1 };
const h = (rec as any).hook;
h(rec);
console.log(rec.a + 1);

// 2. an accessor defined through Object.defineProperty: the getter receives the literal
Object.defineProperty(Object.prototype, "self", {
  get() {
    return this;
  },
  configurable: true,
});
const lit = { b: 2 };
const me = (lit as any).self;
me.b = "s";
console.log(lit.b + 1);

// 3. a setter on Object.prototype takes a `this.k = v` of a constructor (no own property is made)
Object.defineProperty(Object.prototype, "y", {
  set(v: number) {
    this._y = v * 10;
  },
  get() {
    return this._y;
  },
  configurable: true,
});
class Q {
  constructor(v: number) {
    (this as any).y = v;
  }
}
const q = new Q(3);
console.log((q as any).y, Object.keys(q).join(","));

// 4. the defining built-in through an alias
const dp = Object.defineProperty;
const plain = { c: 3 };
dp(Object.prototype, "z", { value: 7, configurable: true });
console.log((plain as any).z, ({} as any).z, plain.c);

// 5. a key nobody wrote is still undefined
const other = { d: 4 };
console.log((other as any).nothere, other.d * 2);
