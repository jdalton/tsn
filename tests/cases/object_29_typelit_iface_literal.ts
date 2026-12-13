// An "interface" written as a type literal with methods (@noble/curves' IDER), used with an object literal; the nested objects inside also have methods
class DERErr extends Error {
  constructor(m = '') { super(m); }
}
type IDER = {
  Err: typeof DERErr;
  _tlv: {
    encode: (tag: number, data: string) => string;
    decode(tag: number, data: string): { v: string; l: string };
  };
  hexFromSig(sig: { r: bigint; s: bigint }): string;
};
const _DER: IDER = {
  Err: DERErr,
  _tlv: {
    encode: (tag: number, data: string): string => {
      const { Err: E } = _DER;
      if (tag < 0) throw new E('bad tag');
      return tag.toString(16) + data;
    },
    decode(tag: number, data: string) {
      return { v: data.slice(0, tag), l: data.slice(tag) };
    },
  },
  hexFromSig(sig: { r: bigint; s: bigint }): string {
    const { _tlv: tlv } = _DER;
    return tlv.encode(2, sig.r.toString(16)) + tlv.encode(2, sig.s.toString(16));
  },
};
export const DER: IDER = (() => {
  Object.freeze(_DER._tlv);
  return Object.freeze(_DER);
})();
console.log(DER.hexFromSig({ r: 10n, s: 255n }), DER._tlv.decode(2, 'abcd').l);
try { DER._tlv.encode(-1, ''); } catch (e) { console.log(e instanceof DER.Err, (e as Error).message); }
