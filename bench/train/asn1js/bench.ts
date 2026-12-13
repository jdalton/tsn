// asn1js: build ASN.1 structures (sequences, integers, OIDs, strings, bit strings, times), BER / DER encode, decode and compare.
import * as asn1js from "asn1js";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function node(d: number): any { const r = rnd(d > 2 ? 7 : 10); switch (r) { case 0: return new asn1js.Integer({ value: rnd(1000000) - 500000 }); case 1: return new asn1js.Boolean({ value: rnd(2) == 0 }); case 2: return new asn1js.Utf8String({ value: "str" + rnd(1000) + "é" }); case 3: return new asn1js.ObjectIdentifier({ value: "1.2.840." + rnd(1000) + "." + rnd(100) }); case 4: return new asn1js.OctetString({ valueHex: new Uint8Array(Array.from({ length: rnd(20) }, () => rnd(256))).buffer }); case 5: return new asn1js.BitString({ valueHex: new Uint8Array([rnd(256), rnd(256)]).buffer, unusedBits: rnd(8) }); case 6: return new asn1js.Null(); case 7: return new asn1js.Sequence({ value: Array.from({ length: rnd(5) }, () => node(d + 1)) }); case 8: return new asn1js.Set({ value: Array.from({ length: rnd(4) }, () => node(d + 1)) }); default: return new asn1js.PrintableString({ value: "PS" + rnd(99) }); } }
const hex = (b: ArrayBuffer) => Buffer.from(b).toString("hex");
let h = 1, acc = 0, ok = 0;
for (let i = 0; i < 20000; i++) {
  const n = node(0), der = n.toBER(); acc += der.byteLength; h = hash(h, hex(der));
  const dec = asn1js.fromBER(der);
  if (dec.offset !== -1) { const again = dec.result.toBER(); if (hex(again) === hex(der)) ok++; h = hash(h, dec.result.toString().length + ""); if (asn1js.compareSchema(dec.result, dec.result, n.constructor === asn1js.Sequence ? new asn1js.Sequence({ value: [] }) : dec.result).verified) acc++; }
}
console.log("acc", acc, "ok", ok, "hash", h);
