// Named groups destructured by object type (ms), and m.groups used only as a condition
const m = /^(?<value>\d+)(?<unit>[a-z]+)?/.exec("12x")!;
const g = m.groups as { value: string; unit?: string };
console.log(g.value, g.unit);
const { value, unit } = m.groups as { value: string; unit?: string };
console.log(value, unit);
const m2 = /^(?<value>\d+)(?<unit>[a-z]+)?/.exec("5")!;
const { value: v2, unit: u2 = "ms" } = m2.groups as { value: string; unit?: string };
console.log(v2, u2);
function p(s: string): number {
  const match = /^(?<value>-?\d*\.?\d+) *(?<unit>ms|s|m)?$/i.exec(s);
  if (!match?.groups) return NaN;
  const { value, unit = "ms" } = match.groups as { value: string; unit?: string };
  return parseFloat(value) * (unit === "s" ? 1000 : unit === "m" ? 60000 : 1);
}
console.log(p("5"), p("2s"), p("1.5m"), p("x"));
