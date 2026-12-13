// libphonenumber-js: parse, validate and format generated phone numbers for many countries (national / international / E.164 /
// RFC 3966), find numbers in text, as-you-type formatting and number types.
import { parsePhoneNumberFromString, AsYouType, findPhoneNumbersInText, getCountryCallingCode, isSupportedCountry, getExampleNumber, validatePhoneNumberLength, formatIncompletePhoneNumber } from "libphonenumber-js/max";
import examples from "libphonenumber-js/mobile/examples";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const countries: any[] = ["US", "GB", "DE", "FR", "IN", "BR", "JP", "CN", "RU", "AU", "MX", "IT", "ES", "NL", "SE", "CH", "PL", "TR", "ZA", "KR", "AR", "CA", "SG", "NG", "EG"];
const ex = countries.map(c => getExampleNumber(c, examples as any)!);
function mutate(s: string): string { const k = 1 + rnd(s.length - 1); switch (rnd(6)) { case 0: return s.slice(0, k) + rnd(10) + s.slice(k + 1); case 1: return s.slice(0, s.length - 1 - rnd(3)); case 2: return s + rnd(100); case 3: return s.slice(0, k) + " " + s.slice(k, k + 3) + "-" + s.slice(k + 3); default: return s.slice(0, k) + rnd(10) + s.slice(k + 1); } }
let h = 135, valid = 0, possible = 0, found = 0, bytes = 0;
const types = new Map<string, number>();
for (let i = 0; i < 12000; i++) {
  const ci = rnd(countries.length), c = countries[ci], base = ex[ci];
  const raw = rnd(3) == 0 ? mutate(base.number) : rnd(2) == 0 ? mutate(base.formatNational()) : mutate(base.formatInternational());
  const p = parsePhoneNumberFromString(raw, c);
  if (p) { if (p.isPossible()) possible++; if (p.isValid()) { valid++; const t = String(p.getType()); types.set(t, (types.get(t) ?? 0) + 1); }
    const s = p.number + "|" + p.formatNational() + "|" + p.formatInternational() + "|" + p.getURI() + "|" + p.format("IDD", { fromCountry: countries[(ci + 1) % countries.length] }) + "|" + (p.country ?? "?") + "|" + p.countryCallingCode + "|" + p.isNonGeographic() + "|" + p.isEqual(base);
    bytes += s.length; if (i % 3 == 0) h = hash(h, s); }
  if (i % 4 == 0) { const t = new AsYouType(c); let out = ""; for (const ch of raw) out = t.input(ch); h = hash(h, out + (t.getNumber()?.number ?? "") + t.isValid() + (t.getCountry() ?? "") + formatIncompletePhoneNumber(raw.slice(0, 6), c) + String(validatePhoneNumberLength(raw, c))); }
  if (i % 20 == 0) { const text = word() + " call " + base.formatInternational() + " or " + raw + ", fax: " + ex[(ci + 3) % ex.length].formatNational() + " (" + word() + ") 12345"; const fs = findPhoneNumbersInText(text, c); found += fs.length; for (const f of fs) h = hash(h, f.number.number + ":" + f.startsAt + ":" + f.endsAt); }
}
console.log("valid", valid, "possible", possible, "found", found, "bytes", bytes, "hash", h, getCountryCallingCode("IN"), isSupportedCountry("XX"));
console.log([...types].sort().join(" "));
