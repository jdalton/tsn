// ip-address + ibantools + psl: IPv4 / IPv6 parsing, canonical forms, subnets and ranges; IBAN and BIC validation,
// composition and formatting; public-suffix lookups for generated host names.
import { Address4, Address6 } from "ip-address";
import * as ibantools from "ibantools";
import pslNs from "psl";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const psl: any = (pslNs as any).parse ? pslNs : (pslNs as any).default, ib: any = (ibantools as any).isValidIBAN ? ibantools : (ibantools as any).default;
const tlds = ["com", "co.uk", "org", "com.au", "github.io", "co.jp", "de", "blogspot.com", "ac.nz", "xn--p1ai", "k12.ca.us", "invalidtld9", "s3.amazonaws.com"], ccs = ["DE", "GB", "FR", "NL", "ES", "IT", "CH", "NO", "BE", "AT"];
const hex = () => rnd(65536).toString(16);
function v6(): string { const k = rnd(5); if (k == 0) return hex() + ":" + hex() + "::" + hex(); if (k == 1) return "::ffff:" + rnd(256) + "." + rnd(256) + "." + rnd(256) + "." + rnd(256); if (k == 2) return "fe80::" + hex() + ":" + hex() + "%eth0"; if (k == 3) return "2001:db8:" + hex() + "::/" + (32 + rnd(64)); return Array.from({ length: 8 }, hex).join(":"); }
let h = 246, valid = 0, total = 0;
for (let i = 0; i < 4200; i++) {
  let s = "";
  const a4s = rnd(256) + "." + rnd(256) + "." + rnd(256) + "." + rnd(i % 37 == 0 ? 999 : 256) + (rnd(2) ? "/" + (8 + rnd(24)) : ""); total++;
  if (Address4.isValid(a4s)) { valid++; const a = new Address4(a4s), b = new Address4(rnd(256) + "." + rnd(256) + ".0.0/16"); s += a.correctForm() + "|" + a.toHex() + "|" + a.bigInt().toString(36) + "|" + a.startAddress().address + "-" + a.endAddress().address + "|" + a.isInSubnet(b) + "|" + a.binaryZeroPad().slice(0, 12) + "|" + a.toGroup6() + "|" + a.reverseForm() + "|" + a.isMulticast() + "|" + Address4.fromBigInt(a.bigInt() + 1n).address; } else s += "bad4";
  const a6s = v6(); total++; try { const a = new Address6(a6s); valid++; s += "#" + a.correctForm() + "|" + a.canonicalForm() + "|" + a.getType() + "|" + a.getScope() + "|" + a.subnetMask + "|" + a.startAddress().correctForm() + "|" + a.isInSubnet(new Address6("2001:db8::/32")) + "|" + a.is4() + "|" + a.to4().address + "|" + a.reverseForm({ omitSuffix: true }).length + "|" + a.getBits(0, 16).toString() + "|" + a.isLinkLocal() + a.isLoopback() + a.isTeredo(); } catch (e) { s += "#bad6" + (e as Error).message.length; }
  const cc = ccs[i % ccs.length], spec = ib.getCountrySpecifications()[cc], bban = Array.from({ length: spec.chars - 4 }, () => rnd(10)).join(""), iban = ib.composeIBAN({ countryCode: cc, bban }), cand = i % 5 == 0 && iban ? iban.slice(0, -1) + ((+iban.slice(-1) + 1) % 10) : iban || cc + "00" + bban; total++; const ok = ib.isValidIBAN(cand); if (ok) valid++;
  const vr = ib.validateIBAN(cand), ex = ib.extractIBAN(cand); s += "#" + ok + "|" + vr.errorCodes.join(",") + "|" + ib.friendlyFormatIBAN(cand) + "|" + ib.electronicFormatIBAN(ib.friendlyFormatIBAN(cand, "-")) + "|" + ex.valid + (ex.bankIdentifier || "") + "|" + ib.isValidBBAN(bban, cc) + "|" + ib.isValidBIC("DEUT" + cc + "FF" + (i % 2 ? "XXX" : "")) + "|" + JSON.stringify(ib.extractBIC("NEDSZAJJ" + (i % 3 ? "XXX" : "1"))).length + "|" + ib.isSEPACountry(cc);
  const host = (rnd(3) == 0 ? "www." : rnd(3) == 0 ? "a.b." : "") + word() + rnd(99) + "." + tlds[rnd(tlds.length)], p = psl.parse(host); s += "#" + p.tld + "|" + p.sld + "|" + p.domain + "|" + p.subdomain + "|" + p.listed + "|" + psl.get(host) + "|" + psl.isValid(host) + "|" + (psl.parse("-" + host).error ? "err" : "ok");
  h = hash(h, s);
}
console.log("valid", valid, "of", total, "hash", h);
