export {};
// Soundness of TypedArray `.length` and `.subarray`/`.slice` fast paths when
// escaped TypedArrays have overridden own properties or mutated prototypes.

const a = new Uint32Array(8);
for (let i = 0; i < 8; i++) a[i] = i + 1;

Object.defineProperty(a, "length", {
  get() {
    return 999;
  },
  configurable: true,
});

function readLen(arr: Uint32Array): number {
  let sum = 0;
  for (let i = 0; i < 3; i++) {
    sum += arr.length;
  }
  return sum;
}

const b = new Uint32Array(4);
const fakeProto = Object.create(Uint32Array.prototype);
Object.defineProperty(fakeProto, "length", {
  get() {
    return 77;
  },
});
Object.setPrototypeOf(b, fakeProto);

const c = new Uint8Array([10, 20, 30, 40]);
(c as any).__proto__ = fakeProto;

const d = new Uint8Array([1, 2, 3, 4]);
Object.defineProperty(d, "subarray", {
  value: () => [42, 43],
  configurable: true,
});

console.log("defprop", readLen(a), a.length);
console.log("setproto", readLen(b), b.length);
console.log("dunderproto", (c as any).length);
const sub = d.subarray(1, 3) as any;
console.log("subarray-override", Array.isArray(sub), sub.length, sub[0], sub[1]);
