// Using bigint for exact division of decimal fractions (the multipleOf approach in pi's schema): 10n ** k far exceeds 64 bits.
interface Dec {
  c: bigint;
  e: number;
}
function decimal(x: number): Dec {
  const parts = Math.abs(x).toString().split("e");
  const mantissa = parts[0];
  const exponent = parts.length > 1 ? parts[1] : "0";
  const point = mantissa.indexOf(".");
  const fraction = point < 0 ? 0 : mantissa.length - point - 1;
  return { c: BigInt(mantissa.replace(".", "")), e: Number(exponent) - fraction };
}
function isMultiple(v: number, d: number): boolean {
  const q = v / d;
  if (Number.isInteger(q)) return true;
  if (!Number.isFinite(q)) return v % d === 0;
  const { c: vc, e: ve } = decimal(v);
  const { c: dc, e: de } = decimal(d);
  return ve >= de ? (vc * 10n ** BigInt(ve - de)) % dc === 0n : vc % (dc * 10n ** BigInt(de - ve)) === 0n;
}
console.log(isMultiple(0.0075, 0.0001), isMultiple(0.0075, 0.0002), isMultiple(1.1, 0.1), isMultiple(1.15, 0.1));
console.log(isMultiple(1e21, 1e-7), isMultiple(1e300, 3e-10), isMultiple(1.5e300, 7e-300), isMultiple(123456.789, 0.001));
console.log(isMultiple(5e-324, 1e300), isMultiple(1e300, 5e-324), isMultiple(9.99e200, 3e-100), isMultiple(9.99e200, 7e-100));
const dm = decimal(123.456e-20);
console.log(dm.c, dm.e);
console.log(10n ** BigInt(300 - -300) % 7n, (10n ** 600n).toString().length);
