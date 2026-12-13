// expect-error: error[TSN2011]: conversion between two kinds of dictionary with values of object is not supported yet: the object fields inside differ or are stored differently, and the container is shared by both sides so it cannot be copied
// The original dictionary is written after it was copied into Record<string, Def>: the copy would not see it, so refuse.
interface Attr { type: string; required?: boolean }
interface Def { description: string; attrs?: Record<string, Attr> }
function first(defs: Record<string, Def>): string { return Object.values(defs).map((d) => d.description).join(","); }
const lit = { defs: { "a.x": { description: "x", attrs: { id: { type: "s" } } }, "b.y": { description: "y", attrs: { id: { type: "t" } } } } };
const before = first(lit.defs);
lit.defs["a.x"] = { description: "changed", attrs: { id: { type: "u" } } };
console.log(before, first(lit.defs));
