// Intl.NumberFormat's useGrouping: every falsy value but undefined means no grouping (temporal-polyfill passes 0).
export {};
for (const v of [0, null, "", NaN, "true", "false", "min2", "always", "auto", true, false, undefined] as any[]) {
  const f = new Intl.NumberFormat("en", { useGrouping: v });
  console.log(JSON.stringify(v), String(v), f.resolvedOptions().useGrouping, f.format(1234567.5), f.format(1234), (1234567.5).toLocaleString("en", { useGrouping: v }));
}
for (const v of [1, "x", 2] as any[]) {
  try { new Intl.NumberFormat("en", { useGrouping: v }); console.log("made"); } catch (e: any) { console.log(e.name, e.message); }
}
console.log(new Intl.NumberFormat("en-US", { useGrouping: 0 as any }).format(12345678), new Intl.NumberFormat("en", { useGrouping: null as any, minimumFractionDigits: 2 }).format(1234.5));
