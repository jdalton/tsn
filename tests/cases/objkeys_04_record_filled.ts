// A Record<"a" | "b" | ..., V> created as `{} as Record<...>` and filled by computed keys, then enumerated:
// keys come in fill order (pi's theme.ts splitThemeColors / Theme constructor)
const TOKENS = { a: { slot: "fg" }, b: { slot: "bg" }, c: { slot: "fg" }, d: { slot: "bg" } } as const;
type Tok = keyof typeof TOKENS;
type Fg = "a" | "c";
type Bg = "b" | "d";
function split(colors: Record<Tok, string | number>): { fg: Record<Fg, string | number>; bg: Record<Bg, string | number> } {
  const fg = {} as Record<Fg, string | number>;
  const bg = {} as Record<Bg, string | number>;
  for (const [key, value] of Object.entries(colors)) {
    if (TOKENS[key as Tok].slot === "bg") bg[key as Bg] = value;
    else fg[key as Fg] = value;
  }
  return { fg, bg };
}
const colors: Record<Tok, string | number> = { c: 1, a: "x", d: "y", b: 2 };
const { fg, bg } = split(colors);
for (const [k, v] of Object.entries(fg)) console.log(k, v);
for (const [k, v] of Object.entries(bg)) console.log(k, v);
const merged = { ...fg, ...bg };
console.log(Object.keys(merged).join(","), JSON.stringify(merged));
// value type that cannot hold undefined; a key never written does not appear
const counts = {} as Record<Tok, number>;
for (const k of ["d", "a", "d"] as Tok[]) counts[k] = (counts[k] ?? 0) + 1;
console.log(Object.entries(counts).map(([k, n]) => k + "=" + n).join(","), Object.keys(counts).length, "b" in counts);
// an object spread together from parameters whose key order is known only at runtime, then enumerated
function joinKeys(a: Record<Fg, string | number>, b: Record<Bg, string | number>): string {
  const all = { ...a, ...b };
  return Object.keys(all).join(",") + " " + Object.values(all).join(",");
}
console.log(joinKeys({ c: 1, a: 2 }, { b: 3, d: 4 }), joinKeys(fg, bg));
