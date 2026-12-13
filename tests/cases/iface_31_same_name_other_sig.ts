// Interface dispatch: a method/field with the same name but a non-matching signature is not an implementation (Point.toBytes(compressed?) and Field.toBytes(n), the point's ZERO and the field's ZERO);
// An optional method on an interface read as a value (`if (!F.isOdd)`), written as a method in the class (IField from @noble/curves)
interface Field<T> {
  ZERO: T;
  toBytes(n: T): string;
  isOdd?(n: T): boolean;
}
class BigField implements Field<bigint> {
  ZERO = 0n;
  toBytes(n: bigint): string {
    return n.toString(16);
  }
  isOdd(n: bigint): boolean {
    return (n & 1n) === 1n;
  }
}
class Pt {
  ZERO: Pt | undefined;
  x: bigint;
  constructor(x: bigint) {
    this.x = x;
    this.ZERO = undefined;
  }
  toBytes(compressed?: boolean): string {
    return (compressed ? 'c' : 'u') + this.x;
  }
}
function use(F: Field<bigint>, n: bigint): string {
  if (!F.isOdd) throw new Error('no isOdd');
  const odd = F.isOdd;
  return `${F.toBytes(n)} ${F.isOdd(n)} ${odd(n + 1n)} ${F.ZERO}`;
}
const p = new Pt(5n);
console.log(use(new BigField(), 255n), p.toBytes(true), p.toBytes(), p.ZERO === undefined);
