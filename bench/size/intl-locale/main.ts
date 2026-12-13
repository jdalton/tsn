// Intl.Locale and getCanonicalLocales (size reference: language-tag data only).
for (const t of ["en", "zh-Hant-TW", "sr-Latn", "und-Arab"]) {
  const l = new Intl.Locale(t);
  console.log(l.baseName, l.maximize().baseName, l.minimize().baseName);
}
console.log(Intl.getCanonicalLocales(["EN-us", "zh-hans-cn"]).join(","));
