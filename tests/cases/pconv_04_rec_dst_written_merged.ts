// (shapes mergeable: one struct, no copy) // The copy (Record<string, Def>) is written: the original would not see it, so refuse.
interface Def { description: string; order?: number }
function add(defs: Record<string, Def>): void { defs["new"] = { description: "added" }; }
const lit = { defs: { "a.x": { description: "x", tag: 1 } } };
add(lit.defs);
console.log(Object.keys(lit.defs).join(","));
