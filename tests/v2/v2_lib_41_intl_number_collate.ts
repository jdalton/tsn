export {};
// Intl.NumberFormat / Collator / Locale / getCanonicalLocales and the locale-sensitive methods with arguments (icu4x)
const xs = [0, -0, 1, -1, 0.5, 2.5, -2.5, 1.005, 0.1 + 0.2, 1234.5678, -1234.5678, 999.9995, 12345678.9, 2 ** 53, 1e21, 5e-324, NaN, Infinity, -Infinity];
const def = new Intl.NumberFormat();
console.log(xs.map((x) => def.format(x)).join(" | "));
console.log(JSON.stringify(def.resolvedOptions()));
const opts: any[] = [
  { style: "percent", maximumFractionDigits: 2 }, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, { maximumSignificantDigits: 3 },
  { useGrouping: false }, { signDisplay: "exceptZero" }, { roundingMode: "halfEven", maximumFractionDigits: 0 }, { minimumIntegerDigits: 3 },
];
for (const o of opts) {
  const f = Intl.NumberFormat("en-US", o);
  console.log(JSON.stringify(o), xs.slice(0, 12).map(f.format).join(" "), JSON.stringify(f.resolvedOptions()));
}
function tryIt(f: () => unknown): void {
  try { console.log(JSON.stringify(f())); } catch (e) { console.log((e as Error).name + ": " + (e as Error).message); }
}
tryIt(() => new Intl.NumberFormat(undefined, { minimumFractionDigits: 5, maximumFractionDigits: 2 }));
tryIt(() => new Intl.NumberFormat(undefined, { maximumSignificantDigits: 22 }));
tryIt(() => new Intl.NumberFormat(undefined, { roundingMode: "nearest" } as any));
tryIt(() => new Intl.NumberFormat(undefined, { style: "currency" }));
tryIt(() => new Intl.NumberFormat("en", { useGrouping: "true" } as any).resolvedOptions().useGrouping);
const nf = new Intl.NumberFormat("EN-us");
console.log(nf instanceof Intl.NumberFormat, Object.prototype.toString.call(nf), Intl.NumberFormat.name, nf.resolvedOptions().locale);
console.log((2340).toLocaleString("en-US"), (1234567.891).toLocaleString("en"), (0.256).toLocaleString("en-US", { style: "percent" }), (5).toLocaleString(), (1234.5).toLocaleString(undefined, { minimumFractionDigits: 2 }));

// collation
const words = ["résumé", "resume", "Resume", "résume", "Zebra", "zebra", "äpfel", "apfel", "Ápfel", "naïve", "naive", "x-y", "x_y", "item-10", "item-9", "😀", "中文", "a b", "ab"];
console.log([...words].sort((a, b) => a.localeCompare(b)).join(" | "));
console.log([...words].sort(new Intl.Collator("en", { sensitivity: "base" }).compare).join(" | "));
console.log("a".localeCompare("á", "en", { sensitivity: "base" }), "a".localeCompare("á", "en", { sensitivity: "accent" }), "a".localeCompare("A", "en-US", { sensitivity: "accent" }), "é".localeCompare("e"));
const co = new Intl.Collator();
console.log(JSON.stringify(co.resolvedOptions()), co.compare("a", "B"), Object.prototype.toString.call(co));

// locales
console.log(Intl.getCanonicalLocales(["en-us", "EN-US", "fr", "iw"]).join(","), Intl.getCanonicalLocales().length, Intl.getCanonicalLocales("zh-hant-tw")[0]);
const l = new Intl.Locale("en-latn-us-u-ca-gregory-hc-h12");
console.log(l.toString(), l.baseName, l.language, l.script, l.region, l.calendar, l.hourCycle, l.numeric, String(new Intl.Locale("zh").maximize()), String(new Intl.Locale("en-Latn-US").minimize()));
tryIt(() => new Intl.Locale(""));
tryIt(() => Intl.getCanonicalLocales("en_US"));
console.log(typeof Intl, Object.prototype.toString.call(Intl), Object.keys(Intl).length);
