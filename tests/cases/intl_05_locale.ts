// Intl.Locale and Intl.getCanonicalLocales: canonicalization (case, aliases), the various properties, maximize / minimize, errors. Compared byte-by-byte with Node 24
const tags = ["en-us", "EN", "zh-hant-tw", "iw", "in", "ji", "sh", "en-u-ca-GREGORY-nu-latn", "de-DE-u-co-phonebk", "und",
  "en-x-foo", "sr-Latn-RS", "ar", "ur", "fa", "he", "ja-JP-u-ca-japanese-hc-h23", "es-419", "en-GB-oxendict", "pt-br", "zh",
  "cmn", "tl", "mo", "aar", "art-lojban", "en-US-POSIX", "en-u-kn", "en-u-kn-true", "en-u-kf-upper-kn-false", "zh-TW", "ko-kr",
  "yue", "zh-HK", "sr-cyrl", "ru", "hi-IN", "th-TH-u-nu-thai", "zh-min-nan", "zh-guoyu", "x-private",
  "root", "i-klingon", "en-u-ca-islamicc", "en-u-ks-primary", "en-u-ms-imperial", "en-u-ca-ethiopic-amete-alem", "en-u-kb-yes", "en-u-co-dict", "sgn-GR", "hy-arevmda", "aa-saaho", "en-POSIX", "en-US-posix-u-ca-gregory",  "en_US", "no-bok", "zh-cmn-Hans-CN", "abcdefghi", "en--US"];
function show(v: string | undefined): string {
  return v === undefined ? "-" : v;
}
for (const s of tags) {
  try {
    const l = new Intl.Locale(s);
    const mx = l.maximize();
    console.log(s, "=>", Intl.getCanonicalLocales(s)[0], l.toString(), l.baseName, show(l.language), show(l.script), show(l.region),
      show(l.calendar), show(l.collation), show(l.hourCycle), show(l.caseFirst), l.numeric, show(l.numberingSystem),
      mx.toString(), show(mx.script), l.minimize().toString());
  } catch (e) {
    console.log(s, "=>", (e as Error).name + ": " + (e as Error).message);
  }
  try {
    console.log("  ", Intl.getCanonicalLocales(s).join(","));
  } catch (e) {
    console.log("  ", (e as Error).name + ": " + (e as Error).message);
  }
}
console.log(Intl.getCanonicalLocales(["en-us", "EN-US", "fr", "iw"]).join(","));
console.log(Intl.getCanonicalLocales().length);
try {
  new Intl.Locale("");
} catch (e) {
  console.log((e as Error).name + ": " + (e as Error).message);
}
// pi's spelling: text direction
const RTL = new Set(["Adlm", "Arab", "Hebr", "Mand", "Nkoo", "Rohg", "Samr", "Syrc", "Thaa", "Yezi"]);
for (const l of ["ar", "he", "fa", "ur", "en", "zh", "ja", "dv", "yi", "ckb"]) {
  const script = new Intl.Locale(l).maximize().script;
  console.log(l, script !== undefined && RTL.has(script) ? "rtl" : "ltr");
}
