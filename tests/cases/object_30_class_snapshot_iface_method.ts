// A class instance passed to a method called through an interface (@noble/curves' DER.hexFromSig(this), where DER is an object literal used as a method-bearing type)
type IDER = {
  hexFromSig(sig: { r: bigint; s: bigint }): string;
  check(o: { r: bigint }): boolean;
};
const DER: IDER = {
  hexFromSig(sig: { r: bigint; s: bigint }): string {
    if (sig === null || typeof sig !== 'object') throw new Error('object expected');
    return sig.r.toString(16) + ':' + sig.s.toString(16);
  },
  check: (o) => o.r > 0n,
};
class Signature {
  readonly r: bigint;
  readonly s: bigint;
  constructor(r: bigint, s: bigint) {
    this.r = r;
    this.s = s;
  }
  toHex(): string {
    return DER.check(this) ? DER.hexFromSig(this) : '-';
  }
}
console.log(new Signature(255n, 4096n).toHex(), new Signature(0n, 2n).toHex());
