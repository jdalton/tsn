// Intl.NumberFormat (decimal, percent) and Intl.PluralRules in other locales (i18next's `{{n, number}}` and plurals in
// de / ru were refused): symbols, grouping (minimum grouping digits, en-IN's), percent placement, NaN, plural rules
const tags = ["en-GB", "en-AU", "en-CA", "en-IN", "de", "de-DE", "de-AT", "de-CH", "fr", "fr-FR", "fr-CA", "es", "es-ES", "es-MX", "it", "it-IT", "pt", "pt-BR", "pt-PT",
  "nl", "nl-NL", "pl", "pl-PL", "ru", "ru-RU", "uk", "uk-UA", "sv", "sv-SE", "tr", "tr-TR", "ja", "ja-JP", "zh", "zh-CN", "ko", "ko-KR", "DE-de", ["ru"]];
const nums = [0, -0, 1, -1, 0.5, 7, 21, 1234, -1234, 12345, 1234567.891, -98765432.1, 1e21, 0.000123, NaN, Infinity, -Infinity, 1000000, 99999.995, 2.5, 11, 104];
const opts: Intl.NumberFormatOptions[] = [{}, { useGrouping: false }, { useGrouping: "always" as any }, { useGrouping: "min2" as any }, { maximumFractionDigits: 0 }, { minimumFractionDigits: 2 },
  { maximumSignificantDigits: 3 }, { signDisplay: "always" }, { signDisplay: "exceptZero" }, { minimumIntegerDigits: 5 }, { style: "percent" }, { style: "percent", maximumFractionDigits: 2, signDisplay: "always" }];
for (const tag of tags) {
  const out: string[] = [];
  for (const o of opts) { const f = new Intl.NumberFormat(tag as any, o); out.push(nums.map((n) => f.format(n)).join("|")); }
  const r = new Intl.NumberFormat(tag as any).resolvedOptions();
  console.log(String(tag), r.locale, r.numberingSystem, JSON.stringify(out));
  const pc = new Intl.PluralRules(tag as any), po = new Intl.PluralRules(tag as any, { type: "ordinal" }), p1 = new Intl.PluralRules(tag as any, { minimumFractionDigits: 1 });
  const sel: string[] = [];
  for (let k = 0; k <= 130; k++) sel.push(pc.select(k).slice(0, 2) + po.select(k).slice(0, 2) + p1.select(k).slice(0, 2));
  for (const k of [1000000, 2000000, 0.5, 1.5, 2.5, 21.3, 101.1, -1, -2, -5]) sel.push(pc.select(k) + "/" + po.select(k));
  console.log(" ", pc.resolvedOptions().locale, pc.resolvedOptions().pluralCategories.join(","), po.resolvedOptions().pluralCategories.join(","), sel.join(" "));
  console.log(" ", (1234.5).toLocaleString(tag as any), (0.256).toLocaleString(tag as any, { style: "percent" }));
}
console.log(Intl.NumberFormat.supportedLocalesOf(["de", "de-AT", "ru-RU"]), Intl.PluralRules.supportedLocalesOf(["ru", "pt-PT"]));
for (const tag of ["ar", "he", "cs"]) {
  const pc = new Intl.PluralRules(tag), p1 = new Intl.PluralRules(tag, { minimumFractionDigits: 1 });
  const sel: string[] = [];
  for (let k = 0; k <= 130; k++) sel.push(pc.select(k).slice(0, 2) + p1.select(k).slice(0, 2));
  console.log(tag, pc.resolvedOptions().locale, pc.resolvedOptions().pluralCategories.join(","), new Intl.PluralRules(tag, { type: "ordinal" }).resolvedOptions().pluralCategories.join(","), sel.join(" "), pc.select(0.5), pc.select(1000), pc.select(1.5));
}
