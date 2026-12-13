// expect-error: error[TSN2012]: the program compares two dynamic values (any / unknown) by identity (===), and an object kind
// The dictionary is compared by identity (against an `object`) after being handed over as Record<string, Def>: a copy would compare unequal, so refuse.
interface Attr { type: string; required?: boolean }
interface Def { description: string; attrs?: Record<string, Attr> }
function same(a: Record<string, Def>, b: object): boolean { return a === b; }
const lit = { defs: { "a.x": { description: "x", attrs: { id: { type: "s" } } } } };
console.log(same(lit.defs, lit.defs));
