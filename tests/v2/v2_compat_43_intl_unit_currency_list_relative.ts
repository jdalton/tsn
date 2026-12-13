// Intl.NumberFormat styles "unit" and "currency", Intl.ListFormat and Intl.RelativeTimeFormat with en data (luxon's
// Duration.toHuman / toRelative, formulajs's DOLLAR): the same text as Node
const out: string[] = [];
const t = (f: () => unknown): string => { try { return String(f()); } catch (e) { return (e as Error).constructor.name + ": " + (e as Error).message; } };
const nums = [0, -0, 1, -1, 2, 1.5, -1234.5, 1234567.891, 0.0004, NaN, Infinity, -Infinity, 21];
const units = ["day", "hour", "kilometer", "byte", "percent", "fahrenheit", "fluid-ounce", "mile-scandinavian", "kilometer-per-hour",
  "mile-per-hour", "mile-per-gallon", "liter-per-kilometer", "byte-per-second", "percent-per-day", "meter-per-meter", "gigabyte"];
for (const u of units) for (const d of ["long", "short", "narrow"]) {
  const nf = new Intl.NumberFormat("en", { style: "unit", unit: u, unitDisplay: d as "long" });
  out.push(u + " " + d + ": " + nums.map((n) => nf.format(n)).join(" | "));
}
out.push(new Intl.NumberFormat("en-US", { style: "unit", unit: "day", minimumFractionDigits: 1, signDisplay: "always" }).format(1));
out.push(JSON.stringify(new Intl.NumberFormat("en", { style: "unit", unit: "kilometer-per-hour", unitDisplay: "long" }).resolvedOptions()));
for (const c of ["USD", "eur", "JPY", "GBP", "CAD", "BHD", "CLF", "XXX", "ABC", "XAU", "AFN", "INR", "CHF"]) for (const disp of ["symbol", "narrowSymbol", "code", "name"]) {
  for (const o of [{}, { currencySign: "accounting" }, { signDisplay: "exceptZero" }, { minimumFractionDigits: 0 }, { maximumFractionDigits: 1 }]) {
    const nf = new Intl.NumberFormat("en-US", { style: "currency", currency: c, currencyDisplay: disp, ...o } as Intl.NumberFormatOptions);
    out.push(c + " " + disp + " " + JSON.stringify(o) + ": " + nums.map((n) => nf.format(n)).join(" | "));
  }
}
out.push(JSON.stringify(new Intl.NumberFormat("en", { style: "currency", currency: "jpy", minimumFractionDigits: 1 }).resolvedOptions()));
out.push(JSON.stringify(new Intl.NumberFormat("en", { currency: "eur", unit: "day" }).resolvedOptions()));
out.push((1234.5).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }));
out.push(t(() => new Intl.NumberFormat("en", { style: "currency" })), t(() => new Intl.NumberFormat("en", { style: "unit" })),
  t(() => new Intl.NumberFormat("en", { currency: "US" })), t(() => new Intl.NumberFormat("en", { unit: "Day" })),
  t(() => new Intl.NumberFormat("en", { style: "unit", unit: "meter-per-xyz" })), t(() => new Intl.NumberFormat("en", { style: "currency", currency: "usd", currencyDisplay: "x" as "code" })),
  t(() => new Intl.NumberFormat("en", { style: "unit", unit: "day", unitDisplay: "x" as "long" })));
for (const type of ["conjunction", "disjunction", "unit"]) for (const style of ["long", "short", "narrow"]) {
  const lf = new Intl.ListFormat("en", { type, style } as Intl.ListFormatOptions);
  const r: string[] = [];
  for (let k = 0; k < 6; k++) r.push(lf.format(["a", "bb", "c c", "d", "e", "f"].slice(0, k)));
  out.push(type + " " + style + ": " + r.join(" | ") + " :: " + JSON.stringify(lf.formatToParts(["x", "y", "z", "w"])));
}
out.push(JSON.stringify(new Intl.ListFormat().resolvedOptions()), new Intl.ListFormat("en").format(new Set(["x", "y"])), (new Intl.ListFormat("en").format as unknown as () => string)());
out.push(t(() => new Intl.ListFormat("en", { type: "x" } as unknown as Intl.ListFormatOptions)), t(() => new Intl.ListFormat("en").format(["a", 1] as string[])),
  t(() => new Intl.ListFormat("en").format(null as unknown as string[])), t(() => (Intl.ListFormat as unknown as () => void)()));
for (const style of ["long", "short", "narrow"]) for (const numeric of ["always", "auto"]) {
  const rf = new Intl.RelativeTimeFormat("en", { style, numeric } as Intl.RelativeTimeFormatOptions);
  for (const u of ["year", "quarters", "month", "week", "day", "hours", "minute", "second"]) {
    out.push(style + " " + numeric + " " + u + ": " + [-2, -1, -0, 0, 1, 2, 1.5, -1234.5, 1.0004, -0.0001, 1e21].map((n) => rf.format(n, u as Intl.RelativeTimeFormatUnit)).join(" | "));
  }
}
const rf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
out.push(JSON.stringify(rf.resolvedOptions()), JSON.stringify(rf.formatToParts(1, "day")), JSON.stringify(new Intl.RelativeTimeFormat("en").formatToParts(-1234.5, "days")),
  JSON.stringify(new Intl.RelativeTimeFormat("en").formatToParts(1, "day")), new Intl.RelativeTimeFormat("en").format("3" as unknown as number, "days"));
out.push(t(() => rf.format(1, "decade" as "day")), t(() => rf.format(NaN, "day")), t(() => rf.format(1, "Day" as "day")), t(() => new Intl.RelativeTimeFormat("en", { numeric: "x" } as unknown as Intl.RelativeTimeFormatOptions)));
out.push(Object.getOwnPropertyNames(Intl.ListFormat.prototype).join(), Object.getOwnPropertyNames(Intl.RelativeTimeFormat.prototype).join(),
  String(Intl.ListFormat.length) + Intl.RelativeTimeFormat.length, Object.prototype.toString.call(rf), Intl.ListFormat.supportedLocalesOf(["en-GB"]).join());
for (const l of out) console.log(l);
