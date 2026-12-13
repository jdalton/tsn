// A generic function value <T>(Fp: IField<T>, n: T) => T (the sqrt returned by FpSqrt from @noble/curves): T is erased as a dynamic value
interface IField<T> { ORDER: bigint; ONE: T; mul(a: T, b: T): T; pow(a: T, e: bigint): T; eql(a: T, b: T): boolean; }
class F implements IField<bigint> {
  ORDER: bigint; ONE = 1n;
  constructor(p: bigint) { this.ORDER = p; }
  mul(a: bigint, b: bigint): bigint { return (a * b) % this.ORDER; }
  pow(a: bigint, e: bigint): bigint { let r = 1n; let b = a % this.ORDER; while (e > 0n) { if (e & 1n) r = (r * b) % this.ORDER; b = (b * b) % this.ORDER; e >>= 1n; } return r; }
  eql(a: bigint, b: bigint): boolean { return a === b; }
}
function assertIsSquare<T>(Fp: IField<T>, root: T, n: T): void {
  if (!Fp.eql(Fp.mul(root, root), n)) throw new Error('Cannot find square root');
}
function sqrt3mod4<T>(Fp: IField<T>, n: T): T {
  const p1div4 = (Fp.ORDER + 1n) / 4n;
  const root = Fp.pow(n, p1div4);
  assertIsSquare(Fp, root, n);
  return root;
}
function FpSqrt(P: bigint): <T>(Fp: IField<T>, n: T) => T {
  if (P % 4n === 3n) return sqrt3mod4;
  return <T>(Fp: IField<T>, n: T): T => { const r = Fp.pow(n, (Fp.ORDER - 1n) / 2n); if (!Fp.eql(r, Fp.ONE)) throw new Error('no'); return n; };
}
const fp = new F(23n);
const s = FpSqrt(23n);
console.log(s(fp, 13n), s(fp, 4n));
const fp2 = new F(13n);
const s2 = FpSqrt(13n);
console.log(s2(fp2, 4n));
try { s(fp, 5n); } catch (e) { console.log((e as Error).message); }
