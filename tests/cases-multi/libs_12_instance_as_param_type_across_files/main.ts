// A class instance is passed in another file as that field-only object type (weierstrass.ts's `DER.hexFromSig(this)`):
// The implementation file comes first; only when this file is scanned does it become known that the type must be represented as an interface, and the implementation copy must follow along.
import { DER } from "./der.ts"

class Signature {
  readonly r: bigint
  readonly s: bigint
  recovery = 0
  constructor(r: bigint, s: bigint) {
    this.r = r
    this.s = s
  }
  toHex(): string {
    return DER.hexFromSig(this)
  }
  total(): bigint {
    return DER.sum(this)
  }
}

const sig = new Signature(255n, 4096n)
console.log(sig.toHex(), sig.total())
console.log(DER.hexFromSig({ r: 1n, s: 2n }), DER.sum({ r: 10n, s: 32n }))
