// docs/bugs.md (w-reflect): a write through a value narrowed out of unknown reaches the original when the dynamic value is that object.
interface Cfg { n: number; name: string }
function isCfg(v: unknown): v is Cfg { return typeof v === "object" && v !== null && typeof (v as any).n === "number"; }
const orig: Cfg = { n: 3, name: "x" };
const v: unknown = orig;
if (isCfg(v)) { v.n = 10; }
console.log(orig.n, (v as Cfg).n, JSON.stringify(v));
