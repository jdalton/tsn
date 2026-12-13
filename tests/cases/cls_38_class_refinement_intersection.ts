// Intersection of a class instance and an object type that only describes existing properties more precisely (@noble/curves's RecoveredSignature = Signature & { recovery: number })
interface Sig {
  readonly r: bigint;
  readonly recovery?: number;
  addBit(b: number): Sig & { readonly recovery: number };
  show(): string;
}
function make() {
  class Signature implements Sig {
    readonly r: bigint;
    readonly recovery?: number;
    constructor(r: bigint, recovery?: number) {
      this.r = r;
      if (recovery != null) this.recovery = recovery;
    }
    addBit(b: number): Recovered {
      return new Signature(this.r, b) as Recovered;
    }
    show(): string {
      return `${this.r}/${this.recovery}`;
    }
  }
  type Recovered = Signature & { recovery: number };
  return Signature;
}
const S = make();
const s = new S(7n);
const rs = s.addBit(2);
console.log(s.show(), rs.show(), rs.recovery + 1);
const i: Sig = s;
const ri = i.addBit(3);
console.log(ri.recovery * 2, ri.show());
