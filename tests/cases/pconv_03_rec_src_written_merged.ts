// (shapes mergeable: one struct, no copy) // The original dictionary is written after it was copied into Record<string, Def>: the copy would not see it, so refuse.
interface Def { description: string; order?: number }
function first(defs: Record<string, Def>): string { return Object.values(defs).map((d) => d.description).join(","); }
const lit = { defs: { "a.x": { description: "x", tag: 1 }, "b.y": { description: "y", tag: 2 } } };
const before = first(lit.defs);
lit.defs["a.x"] = { description: "changed", tag: 3 };
console.log(before, first(lit.defs));
