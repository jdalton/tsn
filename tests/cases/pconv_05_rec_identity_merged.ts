// (shapes mergeable: one struct, no copy) // The dictionary is compared by identity after being handed over as Record<string, Def>: a copy would compare unequal, so refuse.
interface Def { description: string; order?: number }
function same(a: Record<string, Def>, b: object): boolean { return a === b; }
const lit = { defs: { "a.x": { description: "x", tag: 1 } } };
console.log(same(lit.defs, lit.defs));
