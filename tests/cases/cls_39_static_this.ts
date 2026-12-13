// this in a static method (@noble/curves's this.fromBytes(…) in Signature.fromHex): with no subclass it is the class itself
class Pt {
  x: number;
  constructor(x: number) { this.x = x; }
  static fromNum(n: number): Pt { return new Pt(n); }
  static fromStr(s: string): Pt { return this.fromNum(Number(s)); }
  static zero = 0;
  static base(): number { return this.zero + 1; }
}
function mk(k: number) {
  class Sig {
    r: number;
    constructor(r: number) { this.r = r * k; }
    static fromBytes(b: number[]): Sig { return new Sig(b[0]); }
    static fromHex(h: string) { return this.fromBytes([parseInt(h, 16)]); }
  }
  return Sig;
}
console.log(Pt.fromStr('41').x, Pt.base());
const S = mk(2);
console.log(S.fromHex('ff').r);
