// validator: check generated strings with a spread of validators (email, URL, IP, UUID, credit card, IBAN, ISO dates, JSON,
// numbers, hex colours, MAC, base64, JWT-ish, slugs, postal codes, mobile phones) and sanitizers (escape, trim, normalizeEmail...).
import validator from "validator";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function digits(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += rnd(10); return s; }
function hex(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += rnd(16).toString(16); return s; }
function sample(k: number): string {
  const bad = rnd(4) == 0;
  switch (k) {
    case 0: return word() + (bad ? "" : "@") + word() + ".com";
    case 1: return (bad ? "htp:/" : "https://") + word() + "." + word() + ".org/" + word() + "?q=" + rnd(99) + "#" + word();
    case 2: return rnd(256) + "." + rnd(256) + "." + rnd(256) + "." + (bad ? 999 : rnd(256));
    case 3: return hex(8) + "-" + hex(4) + "-4" + hex(3) + "-a" + hex(3) + "-" + hex(bad ? 11 : 12);
    case 4: return bad ? digits(16) : "4111111111111111";
    case 5: return "2026-" + (bad ? "13" : "0" + (1 + rnd(9))) + "-1" + rnd(10) + "T10:20:30Z";
    case 6: return bad ? "{a:1}" : JSON.stringify({ a: rnd(9), b: [word()] });
    case 7: return (rnd(2) == 0 ? "-" : "") + digits(1 + rnd(6)) + (bad ? "x" : rnd(2) == 0 ? "." + digits(2) : "");
    case 8: return "#" + hex(bad ? 5 : 6);
    case 9: return hex(2) + ":" + hex(2) + ":" + hex(2) + ":" + hex(2) + ":" + hex(2) + (bad ? "" : ":" + hex(2));
    case 10: return bad ? word() + "!" : "aGVsbG8gd29ybGQ=";
    case 11: return word() + (bad ? " " : "-") + word() + "-" + rnd(99);
    case 12: return bad ? digits(4) : digits(5);
    case 13: return "+1" + (bad ? digits(5) : "202555" + digits(4));
    case 14: return "  <b>" + word() + "</b> & \"" + word() + "\"  ";
    default: return "DE" + digits(bad ? 10 : 20);
  }
}
let h = 61, ok = 0, bytes = 0;
const b = (x: boolean) => { if (x) ok++; };
for (let i = 0; i < 160000; i++) {
  const k = i % 16, s = sample(k);
  switch (k) {
    case 0: b(validator.isEmail(s)); h = hash(h, String(validator.normalizeEmail("  " + s.toUpperCase() + " "))); break;
    case 1: b(validator.isURL(s, { require_protocol: true })); b(validator.isFQDN(s.split("/")[2] ?? "")); break;
    case 2: b(validator.isIP(s, 4)); b(validator.isIPRange(s + "/24")); break;
    case 3: b(validator.isUUID(s, 4)); b(validator.isUUID(s)); break;
    case 4: b(validator.isCreditCard(s)); b(validator.isLuhnNumber(s)); break;
    case 5: b(validator.isISO8601(s, { strict: true })); b(validator.isRFC3339(s)); b(validator.isDate(s.slice(0, 10))); break;
    case 6: b(validator.isJSON(s)); break;
    case 7: b(validator.isNumeric(s)); b(validator.isInt(s, { min: -5000, max: 500000 })); b(validator.isFloat(s)); b(validator.isDecimal(s, { decimal_digits: "2" })); bytes += validator.toFloat(s) > 0 ? 1 : 0; break;
    case 8: b(validator.isHexColor(s)); b(validator.isHexadecimal(s.slice(1))); break;
    case 9: b(validator.isMACAddress(s)); break;
    case 10: b(validator.isBase64(s)); b(validator.isAscii(s)); b(validator.isAlphanumeric(s)); break;
    case 11: b(validator.isSlug(s)); b(validator.isLowercase(s)); b(validator.isLength(s, { min: 8, max: 20 })); b(validator.contains(s, "alpha")); break;
    case 12: b(validator.isPostalCode(s, "US")); b(validator.isPostalCode(s, "any")); break;
    case 13: b(validator.isMobilePhone(s, "en-US")); b(validator.isMobilePhone(s)); break;
    case 14: { const e = validator.escape(s), t = validator.trim(validator.stripLow(s)), w = validator.whitelist(s, "a-z"), u = validator.unescape(e); bytes += e.length + t.length + w.length; h = hash(h, e + t + validator.blacklist(u, "<>&") + validator.ltrim(s) + validator.rtrim(s, " \"")); break; }
    default: b(validator.isIBAN(s)); b(validator.isAlpha(s.slice(0, 2))); b(validator.isEmpty(s)); b(validator.equals(s, s)); b(validator.matches(s, /^DE\d+$/));
  }
}
console.log("ok", ok, "bytes", bytes, "hash", h);
