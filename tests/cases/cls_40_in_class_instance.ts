// @noble/hashes's isBytes: after narrowing unknown via ArrayBuffer.isView, ask constructor.name and 'BYTES_PER_ELEMENT' in a
function isBytes(a: unknown): a is Uint8Array {
  return (
    a instanceof Uint8Array ||
    (ArrayBuffer.isView(a) &&
      a.constructor.name === 'Uint8Array' &&
      'BYTES_PER_ELEMENT' in a &&
      a.BYTES_PER_ELEMENT === 1)
  );
}
const xs: unknown[] = [new Uint8Array(2), new Uint16Array(2), new DataView(new ArrayBuffer(4)), [1, 2], 'ab', null];
console.log(xs.map((x) => isBytes(x)).join(','));
class A { x = 1; m(): number { return this.x; } }
class B extends A { y?: string; }
const as: A[] = [new A(), new B()];
console.log(as.map((a) => ['x' in a, 'y' in a, 'm' in a, 'z' in a, 'toString' in a].join('/')).join(' '));
const vs: ArrayBufferView[] = [new Uint8Array(1), new DataView(new ArrayBuffer(2)), new Float64Array(1)];
console.log(vs.map((v) => 'BYTES_PER_ELEMENT' in v).join(','));
