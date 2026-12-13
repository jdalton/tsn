// i18n-iso-countries: country code <-> name lookups in several languages (alpha2 / alpha3 / numeric, getName / getNames, getAlpha2Code) over generated queries.
import countries from "i18n-iso-countries/index.js";
import en from "i18n-iso-countries/langs/en.json" with { type: "json" };
import de from "i18n-iso-countries/langs/de.json" with { type: "json" };
import fr from "i18n-iso-countries/langs/fr.json" with { type: "json" };
import ja from "i18n-iso-countries/langs/ja.json" with { type: "json" };
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
countries.registerLocale(en as any); countries.registerLocale(de as any); countries.registerLocale(fr as any); countries.registerLocale(ja as any);
const a2 = Object.keys(countries.getAlpha2Codes()), langs = ["en", "de", "fr", "ja"];
let h = 1, acc = 0;
for (let i = 0; i < 120000; i++) {
  const c = a2[rnd(a2.length)], l = langs[rnd(4)];
  const name = countries.getName(c, l, { select: rnd(2) ? "official" : "alias" }) as string; acc += name ? name.length : 0;
  const back = countries.getAlpha2Code(name, l); if (back === c) acc++;
  h = hash(h, c + countries.alpha2ToAlpha3(c) + countries.alpha2ToNumeric(c) + countries.isValid(c) + countries.toAlpha3(c));
  if (i % 4000 == 0) h = hash(h, JSON.stringify(Object.entries(countries.getNames(l)).slice(0, 15)) + countries.getSimpleAlpha2Code("Deutschland", "de"));
}
console.log("acc", acc, "hash", h, a2.length);
