// asn1.js: define ASN.1 structures (X.509-like certificate, RSA key, choice / optional / explicit / implicit tags),
// encode generated values to DER and PEM, and decode them back.
import asn1Ns from "asn1.js";
import BNns from "bn.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const asn1: any = (asn1Ns as any).define ? asn1Ns : (asn1Ns as any).default, BN: any = (BNns as any).BN ?? (BNns as any).default ?? BNns;
const AlgorithmIdentifier = asn1.define("AlgorithmIdentifier", function (this: any) { this.seq().obj(this.key("algorithm").objid(), this.key("parameters").optional().any()); });
const Name = asn1.define("Name", function (this: any) { this.seqof(asn1.define("RDN", function (this: any) { this.setof(asn1.define("ATV", function (this: any) { this.seq().obj(this.key("type").objid(), this.key("value").utf8str()); })); })); });
const Validity = asn1.define("Validity", function (this: any) { this.seq().obj(this.key("notBefore").utctime(), this.key("notAfter").gentime()); });
const RSAKey = asn1.define("RSAPublicKey", function (this: any) { this.seq().obj(this.key("modulus").int(), this.key("publicExponent").int()); });
const Ext = asn1.define("Extension", function (this: any) { this.seq().obj(this.key("extnID").objid(), this.key("critical").bool().def(false), this.key("extnValue").octstr()); });
const General = asn1.define("GeneralName", function (this: any) { this.choice({ rfc822Name: this.implicit(1).ia5str(), dNSName: this.implicit(2).ia5str(), ip: this.implicit(7).octstr() }); });
const TBS = asn1.define("TBS", function (this: any) { this.seq().obj(this.key("version").def("v1").explicit(0).int({ 0: "v1", 1: "v2", 2: "v3" }), this.key("serial").int(), this.key("signature").use(AlgorithmIdentifier), this.key("issuer").use(Name), this.key("validity").use(Validity), this.key("subject").use(Name), this.key("key").seq().obj(this.key("algorithm").use(AlgorithmIdentifier), this.key("bits").bitstr()), this.key("alt").optional().explicit(2).seqof(General), this.key("extensions").optional().explicit(3).seqof(Ext), this.key("usage").optional().enum({ 0: "sign", 1: "encrypt", 2: "both" })); });
const Cert = asn1.define("Certificate", function (this: any) { this.seq().obj(this.key("tbs").use(TBS), this.key("alg").use(AlgorithmIdentifier), this.key("sig").bitstr()); });
const bytes = (n: number) => Buffer.from(Array.from({ length: n }, () => rnd(256))), name = () => Array.from({ length: 1 + rnd(3) }, (_, k) => [{ type: [2, 5, 4, 3 + k * 3], value: word() + " é " + word() }]);
let h = 286, total = 0;
for (let i = 0; i < 3000; i++) {
  const mod = new BN(bytes(64 + rnd(64))), keyDer = RSAKey.encode({ modulus: mod, publicExponent: new BN(65537) }, "der"), t0 = Date.UTC(2020 + rnd(5), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60));
  const cert = { tbs: { version: ["v1", "v2", "v3"][i % 3], serial: new BN(bytes(8 + rnd(12))), signature: { algorithm: [1, 2, 840, 113549, 1, 1, 11], parameters: Buffer.from([5, 0]) }, issuer: name(), validity: { notBefore: t0, notAfter: t0 + 86400000 * (30 + rnd(700)) }, subject: name(), key: { algorithm: { algorithm: [1, 2, 840, 113549, 1, 1, 1] }, bits: { unused: 0, data: keyDer } }, ...(i % 2 ? { alt: [{ type: "dNSName", value: word() + ".example" }, { type: "rfc822Name", value: word() + "@x.org" }, { type: "ip", value: bytes(4) }] } : {}), ...(i % 3 ? { extensions: Array.from({ length: 1 + rnd(4) }, (_, k) => ({ extnID: [2, 5, 29, 14 + k], critical: rnd(2) == 0, extnValue: bytes(4 + rnd(30)) })) } : {}), ...(i % 5 == 0 ? { usage: ["sign", "encrypt", "both"][rnd(3)] } : {}) }, alg: { algorithm: [1, 2, 840, 113549, 1, 1, 11] }, sig: { unused: rnd(8), data: bytes(32 + rnd(32)) } };
  const der = Cert.encode(cert, "der"), pem = Cert.encode(cert, "pem", { label: "CERTIFICATE" }), back = Cert.decode(der, "der"), back2 = Cert.decode(pem, "pem", { label: "CERTIFICATE" }), key = RSAKey.decode(back.tbs.key.bits.data, "der");
  let s = der.length + ":" + pem.length + ":" + back.tbs.version + ":" + back.tbs.serial.toString(16) + ":" + back.tbs.signature.algorithm.join(".") + ":" + back.tbs.issuer.map((r: any) => r[0].type.join(".") + "=" + r[0].value).join("/") + ":" + back.tbs.validity.notBefore + ":" + back.tbs.validity.notAfter + ":" + key.modulus.eq(mod) + key.publicExponent.toString() + ":" + (back.tbs.alt ? back.tbs.alt.map((g: any) => g.type + (typeof g.value == "string" ? g.value : g.value.toString("hex"))).join(",") : "-") + ":" + (back.tbs.extensions ? back.tbs.extensions.map((e: any) => e.extnID.join(".") + e.critical + e.extnValue.length).join(",") : "-") + ":" + back.tbs.usage + ":" + back.sig.unused + back.sig.data.toString("base64").slice(0, 12) + ":" + (Cert.encode(back2, "der").equals(der));
  if (i % 20 == 0) { const r = Cert.decode(der.subarray(0, der.length - 3 - rnd(20)), "der", { partial: true }); s += "|P" + (r.errors ? r.errors.length : 0) + ":" + (r.result ? Object.keys(r.result).length : 0); try { Cert.decode(Buffer.concat([Buffer.from([0x31]), der.subarray(1)]), "der"); s += "?"; } catch (e: any) { s += "|E" + String(e.message).slice(0, 60); } }
  total += der.length; h = hash(h, s);
}
console.log("total", total, "hash", h);
