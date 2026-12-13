// en-GB dates, times and currencies (intl-messageformat formats in en-GB; they were refused): day-first dates, "Sept",
// 24-hour times by default, "am" / "pm" with hour12, US$ / JP¥ and the other currency names that are not en's
const ts = [Date.UTC(2024, 8, 5, 14, 7, 9, 45), Date.UTC(1999, 11, 31, 0, 5, 1, 9), Date.UTC(2024, 0, 1, 12, 0, 0), Date.UTC(1970, 0, 1)];
const W = ["-", "long", "short", "narrow"], Y = ["-", "numeric", "2-digit"], M = ["-", "numeric", "2-digit", "long", "short", "narrow"], N = ["-", "numeric", "2-digit"];
const opt = (k: string[]): Intl.DateTimeFormatOptions => { const o: any = { timeZone: "UTC" }; const names = ["weekday", "year", "month", "day", "hour", "minute", "second"]; k.forEach((v, i) => { if (v !== "-") o[names[i]] = v; }); return o; };
let n = 0, h = 7;
for (const w of W) for (const y of Y) for (const m of M) for (const d of N) for (const hr of ["-", "numeric", "2-digit"]) for (const mi of ["-", "2-digit"]) {
  const o = opt([w, y, m, d, hr, mi, mi === "-" ? "-" : "numeric"]);
  for (const h12 of [undefined, true, false]) {
    const f = new Intl.DateTimeFormat("en-GB", { ...o, hour12: h12 });
    for (const t of ts) { const s = f.format(t); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; }
    n++;
  }
}
console.log("combinations", n, "hash", h);
for (const o of [{}, { dateStyle: "medium" }, { dateStyle: "full", timeStyle: "long" }, { dateStyle: "short", timeStyle: "short", hour12: true }, { month: "short", day: "numeric", year: "numeric" },
  { weekday: "long", month: "long", day: "numeric", year: "numeric" }, { hour: "numeric", minute: "numeric" }, { hour: "numeric", minute: "numeric", hour12: true }, { hourCycle: "h12", hour: "numeric" },
  { month: "short" }, { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", fractionalSecondDigits: 2 }, { timeZoneName: "short" }, { timeStyle: "full" }] as Intl.DateTimeFormatOptions[]) {
  const f = new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" });
  console.log(JSON.stringify(o), JSON.stringify(f.format(ts[0])), JSON.stringify(f.format(ts[1])), f.formatToParts(ts[2]).map((p) => p.type + "=" + p.value).join("|"), JSON.stringify(f.resolvedOptions()));
}
console.log(new Date(ts[0]).toLocaleString("en-GB", { timeZone: "UTC" }), new Date(ts[0]).toLocaleDateString("en-GB", { timeZone: "UTC" }), new Date(ts[0]).toLocaleTimeString("en-GB", { timeZone: "UTC" }),
  new Intl.DateTimeFormat("en-GB", { hour: "numeric", timeZone: "Europe/Berlin" }).format(ts[0]));
for (const c of ["USD", "GBP", "EUR", "JPY", "CAD", "AUD", "INR", "CHF", "BMD", "AFN", "XYZ"]) {
  const out: string[] = [];
  for (const disp of ["symbol", "narrowSymbol", "code", "name"]) for (const o of [{}, { currencySign: "accounting" }, { signDisplay: "always" }, { minimumFractionDigits: 0 }])
    out.push([1234.5, -1, 1, 0, -0.005, NaN].map((x) => new Intl.NumberFormat("en-GB", { style: "currency", currency: c, currencyDisplay: disp, ...o } as any).format(x)).join("|"));
  console.log(c, JSON.stringify(out));
}
console.log((1234.5).toLocaleString("en-GB", { style: "currency", currency: "USD" }), new Intl.NumberFormat("en-GB", { style: "currency", currency: "USD" }).resolvedOptions().locale);
