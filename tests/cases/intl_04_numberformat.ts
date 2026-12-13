// Intl.NumberFormat (en-US): thousands separators, decimals, percent, rounding modes, signs, significant digits, option errors, resolvedOptions. Compared byte-by-byte with Node 24
const xs = [0, -0, 1, -1, 0.5, 1.5, 2.5, -2.5, 1.005, 1.0005, 0.1 + 0.2, 1234.5678, -1234.5678, 999.9995, 1e6, 12345678.9,
  123456789012, 2 ** 53, 12345678901234567890, 1e21, 1.5e300, 5e-324, 1e-7, 0.000123456, NaN, Infinity, -Infinity];

const def = new Intl.NumberFormat();
console.log(xs.map((x) => def.format(x)).join(" | "));
console.log(JSON.stringify(def.resolvedOptions()));

const cases: Intl.NumberFormatOptions[] = [
  { style: "percent" },
  { style: "percent", maximumFractionDigits: 2 },
  { style: "percent", minimumFractionDigits: 1 },
  { minimumFractionDigits: 2 },
  { maximumFractionDigits: 0 },
  { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  { maximumFractionDigits: 20 },
  { minimumIntegerDigits: 3 },
  { minimumIntegerDigits: 3, minimumFractionDigits: 1 },
  { maximumSignificantDigits: 3 },
  { minimumSignificantDigits: 3 },
  { minimumSignificantDigits: 2, maximumSignificantDigits: 4 },
  { useGrouping: false },
  { useGrouping: "min2" },
  { useGrouping: "always" },
  { signDisplay: "always" },
  { signDisplay: "exceptZero" },
  { signDisplay: "negative" },
  { signDisplay: "never" },
  { trailingZeroDisplay: "stripIfInteger", minimumFractionDigits: 2 },
  { roundingMode: "ceil", maximumFractionDigits: 1 },
  { roundingMode: "floor", maximumFractionDigits: 1 },
  { roundingMode: "expand", maximumFractionDigits: 1 },
  { roundingMode: "trunc", maximumFractionDigits: 1 },
  { roundingMode: "halfCeil", maximumFractionDigits: 0 },
  { roundingMode: "halfFloor", maximumFractionDigits: 0 },
  { roundingMode: "halfTrunc", maximumFractionDigits: 0 },
  { roundingMode: "halfEven", maximumFractionDigits: 0 },
  { roundingMode: "halfEven", maximumSignificantDigits: 2 },
];
for (const o of cases) {
  const f = new Intl.NumberFormat(undefined, o);
  console.log(JSON.stringify(o));
  console.log("  " + xs.map((x) => f.format(x)).join(" | "));
  console.log("  " + JSON.stringify(f.resolvedOptions()));
}

const more = [0.05, 0.15, 0.25, 0.35, -0.05, -0.15, 0.0049, -0.0001, 123.456, 9.995, 99.95];
for (const m of ["halfExpand", "halfEven", "halfTrunc", "halfCeil", "halfFloor", "ceil", "floor"] as const) {
  const f = new Intl.NumberFormat("en-US", { roundingMode: m, maximumFractionDigits: 1 });
  console.log(m, more.map((x) => f.format(x)).join(" "));
}
console.log(new Intl.NumberFormat("en").format(1234567.891), new Intl.NumberFormat("en").resolvedOptions().locale);
console.log(new Intl.NumberFormat("EN-us").resolvedOptions().locale);

function tryIt(f: () => unknown): void {
  try {
    console.log(JSON.stringify(f()));
  } catch (e) {
    console.log((e as Error).name + ": " + (e as Error).message);
  }
}
tryIt(() => new Intl.NumberFormat(undefined, { minimumFractionDigits: 5, maximumFractionDigits: 2 }));
tryIt(() => new Intl.NumberFormat(undefined, { maximumFractionDigits: 101 }));
tryIt(() => new Intl.NumberFormat(undefined, { minimumIntegerDigits: 0 }));
tryIt(() => new Intl.NumberFormat(undefined, { maximumSignificantDigits: 22 }));
tryIt(() => new Intl.NumberFormat(undefined, { minimumSignificantDigits: 5, maximumSignificantDigits: 2 }));
tryIt(() => new Intl.NumberFormat(undefined, { roundingMode: "nearest" as Intl.NumberFormatOptions["roundingMode"] }));
tryIt(() => new Intl.NumberFormat(undefined, { signDisplay: "maybe" as Intl.NumberFormatOptions["signDisplay"] }));
tryIt(() => new Intl.NumberFormat(undefined, { style: "currency" }));
tryIt(() => new Intl.NumberFormat(undefined, { useGrouping: "true" }).resolvedOptions().useGrouping);
