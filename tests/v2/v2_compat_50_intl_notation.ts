// Intl.NumberFormat notation scientific / engineering / compact (short, long) in en and en-GB (intl-messageformat's
// ::compact-short and ::scientific were refused): rounding at the place the notation keeps, the magnitude after rounding
const xs = [0, -0, 1, -1, 1.5, 9.99, 9.9996, 99.95, 999.4, 999.5, 999.95, 1000, 1049, 1050, 9950, 9999, 99949, 99950, 999499, 999500, 999999, 1e6, 1.05e6, 1e9, 1e12,
  1.234e14, 9.999e14, 1e15, 1e18, 1e21, -1234, 0.123, 0.00456, 0.000123456, 123456789, 99999, 5e-324, 1.7976931348623157e308, 0.00099995, NaN, Infinity, -Infinity, 2 ** 53, 0.1 + 0.2];
const opts: any[] = [{ notation: "compact" }, { notation: "compact", compactDisplay: "long" }, { notation: "compact", useGrouping: "always" }, { notation: "compact", useGrouping: false },
  { notation: "compact", useGrouping: true }, { notation: "compact", signDisplay: "always" }, { notation: "compact", signDisplay: "exceptZero" },
  { notation: "scientific" }, { notation: "engineering" }, { notation: "scientific", maximumSignificantDigits: 2 }, { notation: "scientific", minimumSignificantDigits: 3 },
  { notation: "scientific", minimumFractionDigits: 2 }, { notation: "engineering", maximumFractionDigits: 0 }, { notation: "engineering", minimumFractionDigits: 1, maximumFractionDigits: 5 },
  { notation: "scientific", signDisplay: "always" }, { notation: "scientific", signDisplay: "negative" }, { notation: "scientific", useGrouping: "always" }];
for (const loc of ["en", "en-US", "en-GB"]) for (const o of opts) {
  const f = new Intl.NumberFormat(loc, o);
  console.log(loc, JSON.stringify(o), xs.map((x) => f.format(x)).join("|"));
}
for (const o of opts.slice(0, 2).concat(opts.slice(7, 9))) console.log(JSON.stringify(new Intl.NumberFormat("en-GB", o).resolvedOptions()));
console.log((1234567).toLocaleString("en", { notation: "compact" } as any), (1234567).toLocaleString("en-GB", { notation: "compact", compactDisplay: "long" } as any));
