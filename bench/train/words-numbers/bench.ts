// speakingurl + latinize + number-to-words + written-number + roman-numerals + numbro: URL slugs with transliteration,
// accent folding, numbers spelled out in several languages, Roman numerals both ways, and number formatting / parsing
// with format strings, over generated inputs.
import getSlugNs from "speakingurl";
import latinizeNs from "latinize";
import n2wNs from "number-to-words";
import writtenNs from "written-number";
import romanNs from "roman-numerals";
import numbroNs from "numbro";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fn = (m: any) => typeof m == "function" ? m : m.default, getSlug = fn(getSlugNs), latinize = fn(latinizeNs), n2w: any = (n2wNs as any).toWords ? n2wNs : (n2wNs as any).default, written = fn(writtenNs), roman: any = (romanNs as any).toRoman ? romanNs : (romanNs as any).default, numbro = fn(numbroNs);
const acc = ["Ærøskøbing", "Straße", "Ünïcödé", "Çà et là", "Żółć", "Ελληνικά", "Привет мир", "naïve café", "Ħaż-Żebbuġ", "đồng", "C'est déjà l'été", "100% & more"], langs = ["en", "es", "fr", "pt", "it", "uk", "id", "tr"], fmts = ["0,0.00", "0.0a", "$0,0", "0.00%", "0b", "0o", "00:00:00", "0.[000]", "+0,0", "(0,0.0)", "0.0e+0"];
let h = 300, total = 0;
for (let i = 0; i < 9000; i++) {
  const t = acc[i % acc.length] + " " + word() + " " + rnd(1000) + " " + acc[(i * 7) % acc.length], n = rnd(1e9) - (i % 5 == 0 ? 5e8 : 0), small = rnd(3999) + 1;
  let s = getSlug(t) + ":" + getSlug(t, { separator: "_", lang: ["en", "de", "fr", "ru"][i % 4], titleCase: i % 3 == 0, truncate: 30, symbols: i % 2 == 0, custom: { "%": " percent " } }) + ":" + getSlug(t, { maintainCase: true, uric: true, mark: true }) + "|" + latinize(t);
  s += "|" + n2w.toWords(n) + ":" + n2w.toOrdinal(small) + ":" + n2w.toWordsOrdinal(small) + "|" + written(Math.abs(n), { lang: langs[i % langs.length] }) + ":" + written(small, { noAnd: true }) + "|" + roman.toRoman(small) + ":" + roman.toArabic(roman.toRoman(small));
  const v = numbro(n / 1000); s += "|" + v.format(fmts[i % fmts.length]) + ":" + v.format({ thousandSeparated: true, mantissa: i % 4, average: i % 3 == 0, forceSign: i % 7 == 0 }) + ":" + v.formatCurrency({ mantissa: 2, spaceSeparated: true }) + ":" + numbro(small * 1024 * 37).format({ output: "byte", base: "binary", mantissa: 1 }) + ":" + numbro(small).format({ output: "ordinal" }) + ":" + numbro.unformat(v.format("0,0.00")) + ":" + numbro(small).add(n).multiply(3).difference(7) + ":" + numbro(small * 61).format({ output: "time" });
  total += s.length; h = hash(h, s);
}
console.log("total", total, "hash", h);
