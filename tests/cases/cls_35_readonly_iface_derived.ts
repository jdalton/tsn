// A value of Readonly<Interface & Required<Pick<Interface, 'k'>>> that is a class instance: represented as the interface itself (@noble/curves's Field() return type)
interface IField<T> { ORDER: bigint; isOdd?(x: T): boolean; add(a: T, b: T): T; }
type FpField = IField<bigint> & Required<Pick<IField<bigint>, 'isOdd'>>;
class F implements IField<bigint> {
  readonly ORDER: bigint;
  constructor(o: bigint) { this.ORDER = o; }
  isOdd(x: bigint): boolean { return (x & 1n) === 1n; }
  add(a: bigint, b: bigint): bigint { return (a + b) % this.ORDER; }
}
function Field(o: bigint): Readonly<FpField> { return new F(o); }
function use(f: IField<bigint>, a: bigint): bigint { return f.add(a, a); }
const fp = Field(7n);
console.log(fp.isOdd(3n), fp.add(5n, 4n), use(fp, 6n), fp.ORDER);
