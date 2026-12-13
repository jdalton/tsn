// expect-error: error[TSN2011]: conversion between two kinds of dictionary with values of object is not supported yet: the object fields inside differ or are stored differently, and the container is shared by both sides so it cannot be copied
// The copy (Record<string, Def>) is written: the original would not see it, so refuse.
interface Attr { type: string; required?: boolean }
interface Def { description: string; attrs?: Record<string, Attr> }
function add(defs: Record<string, Def>): void { defs["new"] = { description: "added" }; }
const lit = { defs: { "a.x": { description: "x", attrs: { id: { type: "s" } } } } };
add(lit.defs);
console.log(Object.keys(lit.defs).join(","));
