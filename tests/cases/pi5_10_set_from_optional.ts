// new Set(xs) / new Map(es), where xs may be undefined (pi's theme.ts: new Set(options.dim)): when undefined it is an empty set
type Opts = { dim?: readonly string[]; pairs?: [string, number][]; chars?: string | null };
function make(o: Opts): string {
  const s = new Set(o.dim);
  const m = new Map(o.pairs);
  const c = new Set(o.chars);
  return [s.size, s.has("a"), m.size, m.get("x"), c.size].join(" ");
}
console.log(make({}));
console.log(make({ dim: ["a", "b", "a"], chars: null }));
console.log(make({ pairs: [["x", 1], ["y", 2]], chars: "aab" }));
const u: string[] | undefined = Math.random() > 2 ? ["q"] : undefined;
console.log(new Set(u).size, [...new Set(["z", ...(u ?? [])])].join());
