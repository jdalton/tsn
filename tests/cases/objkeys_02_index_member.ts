// obj[key].member where obj's fields have different object types that all have that member (pi's THEME_TOKENS[key].slot)
interface Desc { slot: "foreground" | "background"; description: string; fallback?: string }
function define<const T extends Readonly<Record<string, Desc>>>(tokens: T): T {
  for (const [name, descriptor] of Object.entries(tokens)) {
    if (descriptor.fallback === undefined) continue;
    const fallback = tokens[descriptor.fallback];
    if (fallback === undefined) throw new Error(`Token ${name} has unknown fallback ${descriptor.fallback}`);
    if (fallback.slot !== descriptor.slot) throw new Error(`Token ${name} has fallback in a different slot`);
  }
  return tokens;
}
const TOKENS = define({
  accent: { slot: "foreground", description: "Primary accent" },
  muted: { slot: "foreground", description: "Muted", fallback: "accent" },
  selectedBg: { slot: "background", description: "Selected" },
  marker: { slot: "background", description: "Marker", fallback: "selectedBg" },
  t1: { slot: "foreground", description: "T1" },
  t2: { slot: "foreground", description: "T2" },
  t3: { slot: "foreground", description: "T3", fallback: "t1" },
  t4: { slot: "background", description: "T4" },
});
type Token = keyof typeof TOKENS;
type Color = { [K in Token]: (typeof TOKENS)[K]["slot"] extends "foreground" ? K : never }[Token];
type Optional = { [K in Token]: (typeof TOKENS)[K] extends { fallback: string } ? K : never }[Token];
const colors: Record<Token, string | number> = { accent: "#fff", muted: 8, selectedBg: "#000", marker: 3, t1: 1, t2: 2, t3: 3, t4: 4 };
const fg: string[] = [];
const bg: string[] = [];
for (const [key, value] of Object.entries(colors)) {
  if (TOKENS[key as Token].slot === "background") bg.push(key + "=" + value);
  else fg.push(key + "=" + value);
}
console.log(fg.join(","), "|", bg.join(","));
for (const k of Object.keys(TOKENS) as Token[]) console.log(k, TOKENS[k].description.length, TOKENS[k].slot);
// narrowing the descriptors by `in` makes them a union of object kinds
const resolved: Partial<Record<Token, string | number>> = { accent: "#111", selectedBg: "#222" };
for (const [rawName, descriptor] of Object.entries(TOKENS)) {
  if (!("fallback" in descriptor)) continue;
  const name = rawName as Token;
  if (resolved[name] !== undefined) continue;
  resolved[name] = resolved[descriptor.fallback as Token];
}
console.log(JSON.stringify(resolved));
