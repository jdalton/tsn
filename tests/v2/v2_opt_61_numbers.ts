export {};
// arithmetic on values of unknown kind: next to a Number the result is a Number (a BigInt throws); >>> never gives a BigInt
const any: any[] = [1, 2.5, "7", null, undefined, true, 4294967297, -1, NaN, { valueOf: () => 9 }, 12n];
function t(f: () => unknown): string {
  try {
    const r = f();
    return typeof r + " " + String(r);
  } catch (e) {
    return (e as Error).message;
  }
}
for (const x of any) {
  console.log(
    [t(() => x | 0), t(() => x >>> 3), t(() => x * 2), t(() => x - 1), t(() => x & 255), t(() => 1 << x), t(() => x >> 1), t(() => ~x), t(() => x % 4), t(() => x / 2), t(() => x ^ (true as any)), t(() => -x)].join(" | "),
  );
}
for (const x of any) for (const y of [2n, 3, undefined]) console.log(t(() => x | (y as any)), t(() => x >>> (y as any)), t(() => x * (y as any)), t(() => x << (y as any)));
// element or undefined: typed arrays past the end in bit operations
const w = new Uint32Array([0xffffffff, 7, 0x80000000]);
let h = 0;
for (let i = -1; i < 5; i++) {
  h = ((h << 5) | (h >>> 27)) ^ w[i] ^ (w[i + 1] & 0xff) ^ (w[i] >>> 1) ^ (w[i] << 1);
  console.log(i, h, w[i] | w[i + 1], w[i] >>> w[i + 1], w[i] >> 4);
}
// destructuring of a known object, undefined and null
class P {
  a = 1;
  b = "x";
  sum() {
    const { a, b } = this;
    return a + b;
  }
}
console.log(new P().sum());
function d(o: any) {
  const { a } = o;
  return a;
}
console.log(d({ a: 5 }), d("str"), d(7), t(() => d(undefined)).slice(0, 18), t(() => d(null)).slice(0, 18));
// a hierarchy deeper and wider than one class: every `new` makes its own instance
abstract class A0 {
  id: number;
  constructor(id: number) {
    this.id = id;
    this.init();
  }
  abstract init(): void;
}
class B0 extends A0 {
  n = 1;
  init() {
    this.id += 1;
  }
  next() {
    this.n = (this.n * 3 + this.id) | 0;
    return this.n;
  }
}
class C0 extends B0 {
  constructor() {
    super(10);
  }
}
class D0 extends B0 {
  m = "d";
  next() {
    return super.next() + 1;
  }
}
class E0 extends A0 {
  constructor(id: number) {
    super(id);
    return id > 5 ? (cached as any) : this;
  }
  init() {}
}
const cached = new E0(1);
console.log(new B0(1).next(), new C0().next(), new D0(4).next(), new D0(4).m, new E0(9) === cached, new E0(2) === cached, new E0(9).id);
class F0 extends C0 {
  f = this.id;
}
const f0 = new F0();
console.log(f0.f, f0.next(), f0.next(), f0 instanceof A0);
