// A class instance passed to a read-only, non-retained object-type parameter (@noble/curves' hexFromSig(this), the parameter is { r: bigint; s: bigint })
function check(o: Record<string, any>, fields: string[]): void {
  if (o === null || typeof o !== 'object') throw new Error('object expected');
  for (const f of fields) if (typeof o[f] !== 'bigint') throw new Error('bad ' + f);
}
function hexFromSig(sig: { r: bigint; s: bigint }): string {
  check(sig, ['r', 's']);
  return sig.r.toString(16) + ':' + sig.s.toString(16);
}
class Signature {
  readonly r: bigint;
  readonly s: bigint;
  readonly recovery?: number;
  constructor(r: bigint, s: bigint, recovery?: number) {
    this.r = r;
    this.s = s;
    if (recovery != null) this.recovery = recovery;
  }
  toHex(): string {
    return hexFromSig(this);
  }
}
console.log(new Signature(255n, 4096n).toHex(), new Signature(1n, 2n, 1).toHex());
