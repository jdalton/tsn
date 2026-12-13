// Entry contracts of a derived class's methods (predict_contract.rs `layout`): the instance's keys come in the real order —
// the base's field definitions, the base constructor's body, the derived class's field definitions, its body. A base whose
// layout is cut (here at `buf`, a key some class has an accessor for, added by `this.buf = ...` with no field definition)
// is only a prefix of the keys: the subclass's fields must not be placed right after it (noble-hashes' SHA1 / HashMD).
class Other {
  get buf(): number { return 7; }
  get length(): number { return 3; }
}
abstract class Hash {
  abstract go(n: number): number;
}
abstract class MD extends Hash {
  readonly blockLen: number;
  readonly outputLen: number;
  declare protected buf: number[];
  protected view: number;
  protected finished = false;
  protected length = 0;
  protected pos = 0;
  constructor(blockLen: number, outputLen: number) {
    super();
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.buf = [blockLen, outputLen];
    this.view = this.buf.length;
  }
  abstract process(x: number): void;
  go(n: number): number {
    for (let i = 0; i < n; i++) this.process(i);
    this.finished = true;
    return this.pos + this.length;
  }
}
class S1 extends MD {
  private A = 1;
  private B = 2;
  private C = 3;
  constructor() {
    super(64, 20);
  }
  process(x: number): void {
    this.A = (this.A + x + this.blockLen) | 0;
    this.B = (this.B ^ this.outputLen ^ this.A) | 0;
    this.C = (this.C + this.view + this.buf[0]) | 0;
    this.pos++;
    this.length += 2;
  }
  sum(): number {
    return this.A + this.B + this.C;
  }
}
// a field initializer in the base that reads a constructor parameter, a derived class with its own body
class B0 {
  a = 1;
  b: number;
  constructor(b: number) {
    this.b = b * 2;
  }
  f(): number {
    return this.a + this.b;
  }
}
class D0 extends B0 {
  c = 5;
  d: string;
  constructor() {
    super(4);
    this.d = "d" + this.c;
  }
  g(): string {
    let s = 0;
    for (let i = 0; i < 1000; i++) s += this.a + this.b + this.c;
    return this.d + s + this.f();
  }
}
const s = new S1();
let t = 0;
for (let r = 0; r < 200; r++) t += s.go(50);
console.log(t, s.sum(), JSON.stringify(Object.keys(s)));
console.log(new D0().g(), JSON.stringify(Object.keys(new D0())));
console.log(new Other().buf + new Other().length);
