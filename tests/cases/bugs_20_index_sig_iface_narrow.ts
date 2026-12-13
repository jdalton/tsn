// docs/bugs.md: `let t: Generic | undefined` (an interface with an index signature) assigned from a Def value, then t.tag read
// (gcc: no such field)
interface Def { tag: string; n: number }
interface Generic { [k: string]: any; tag: string }
const d: Def = { tag: "def", n: 2 };
let t: Generic | undefined;
t = d;
if (t) console.log(t.tag, t["n"]);
