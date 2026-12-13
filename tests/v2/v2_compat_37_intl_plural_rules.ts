// Intl.PluralRules for en (i18next, intl-messageformat, formatjs pick plural keys with it; was "Intl.PluralRules not
// supported yet") and Intl.<constructor>.supportedLocalesOf for en tags (intl-messageformat asks every constructor).
const card: any = new Intl.PluralRules("en"), ord: any = new Intl.PluralRules("en-US", { type: "ordinal" });
const xs: unknown[] = [0, 1, 2, 3, 4, 1.5, -1, -2, "1", "abc", null, true, undefined, 1.0000001, 1.0004, 11, 12, 13, 21, 22, 23, 101, 111, 112, 113, 123, 1e21, -0, NaN, Infinity];
console.log(xs.map((x) => card.select(x as number) + "/" + ord.select(x as number)).join(" "));
console.log(JSON.stringify(card.resolvedOptions()));
console.log(JSON.stringify(ord.resolvedOptions()));
const opts: any[] = [{ minimumFractionDigits: 1 }, { minimumIntegerDigits: 3 }, { maximumSignificantDigits: 1 }, { maximumFractionDigits: 0 },
  { roundingMode: "floor", maximumFractionDigits: 0 }, { minimumSignificantDigits: 2 }, { type: "ordinal", minimumFractionDigits: 1 }, { trailingZeroDisplay: "stripIfInteger", minimumFractionDigits: 2 }];
for (const o of opts) {
  const p = new Intl.PluralRules("en", o);
  console.log(JSON.stringify(o), [1, 2, 1.4, -1.5, 1.1, 0.95, 3].map((x) => p.select(x)).join(" "), JSON.stringify(p.resolvedOptions()));
}
console.log(new Intl.PluralRules().resolvedOptions().locale, new Intl.PluralRules("en-GB").resolvedOptions().locale, new Intl.PluralRules(["en-AU", "en"]).resolvedOptions().locale);
console.log(card.selectRange(1, 2), card.selectRange(2, 1), card.selectRange(1, 1), ord.selectRange(1, 2));
for (const f of [() => card.selectRange(1, undefined as any), () => card.selectRange(NaN, 1), () => card.select(1n as any), () => (Intl.PluralRules as any)("en"),
  () => new Intl.PluralRules("en", { type: "x" as any }), () => new Intl.PluralRules("en", { roundingMode: "x" } as any), () => new Intl.PluralRules("en", { maximumFractionDigits: 200 })]) {
  try { console.log(f()); } catch (e: any) { console.log(e.constructor.name, e.message); }
}
console.log(Object.getOwnPropertyNames(Intl.PluralRules.prototype).join(), Object.getOwnPropertyNames(Intl.PluralRules).join(), Intl.PluralRules.length, Intl.PluralRules.name);
console.log(card.select.length, card.selectRange.length, Object.prototype.toString.call(card), card instanceof Intl.PluralRules, card.constructor === Intl.PluralRules);
console.log(Intl.NumberFormat.supportedLocalesOf(["en-US"]).join(), Intl.DateTimeFormat.supportedLocalesOf("en").join(), Intl.PluralRules.supportedLocalesOf(["en-GB", "en"]).length,
  Intl.Collator.supportedLocalesOf(["EN-gb", "en-GB", "en-u-kn"]).join(), Intl.NumberFormat.supportedLocalesOf([]).length, Intl.NumberFormat.supportedLocalesOf.length);
for (const f of [() => Intl.NumberFormat.supportedLocalesOf("x"), () => Intl.NumberFormat.supportedLocalesOf("en", { localeMatcher: "zz" as any })]) {
  try { console.log(f()); } catch (e: any) { console.log(e.constructor.name, e.message); }
}
// a message-format style plural pick
const msg = (n: number) => ({ one: "# file", other: "# files" } as Record<string, string>)[card.select(n)].replace("#", String(n));
const place = (n: number) => n + ({ one: "st", two: "nd", few: "rd", other: "th" } as Record<string, string>)[ord.select(n)];
console.log([0, 1, 2, 5].map(msg).join(", "), [1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 102].map(place).join(" "));
