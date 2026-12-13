// The signature and implementation each write `{ r: bigint; s: bigint }` once (@noble/curves's DER).
export type IDER = {
  hexFromSig(sig: { r: bigint; s: bigint }): string
  sum: (sig: { r: bigint; s: bigint }) => bigint
}
export const DER: IDER = {
  hexFromSig(sig: { r: bigint; s: bigint }): string {
    return sig.r.toString(16) + ":" + sig.s.toString(16)
  },
  sum: (sig: { r: bigint; s: bigint }): bigint => sig.r + sig.s,
}
