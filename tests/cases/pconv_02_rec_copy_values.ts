// A dictionary whose values are literal-shaped objects handed to Record<string, Def>: copied (nobody writes either kind of dictionary).
interface Attr { type: string; required?: boolean }
interface Def { description: string; attrs?: Record<string, Attr>; order?: number }
interface Schema { name: string; defs: Record<string, Def>; extra?: Record<string, Def> }
function describe(s: Schema): string[] {
  const out: string[] = [];
  for (const [k, d] of Object.entries(s.defs)) {
    out.push(`${k}=${d.description}:${Object.keys(d.attrs ?? {}).join("+")}:${d.order}`);
  }
  out.push(`extra:${s.extra === undefined ? "none" : Object.keys(s.extra).length}`);
  return out;
}
const id = { type: "string", required: true } as const;
const literal = {
  name: "lit",
  defs: {
    "z.last": { description: "first key", attrs: { id } },
    "a.first": { description: "second key", order: 2 },
    "m-mid": { description: "third", attrs: { id, other: { type: "number" } } },
  },
};
console.log(describe(literal).join("\n"));
console.log(literal.defs["z.last"].description, Object.keys(literal.defs).join(","));
const other = { name: "two", defs: { only: { description: "one", attrs: { k: { type: "x" } } } }, extra: { e: { description: "e" } } };
console.log(describe(other).join(" | "));
