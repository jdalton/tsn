// tsn-expect-stop: writing a property of `v` after it was narrowed from a dynamic value
// docs/bugs.md (w-reflect): a value narrowed by a type guard is the same object as the original.
interface Cfg { n: number; name: string }
function isCfg(v: unknown): v is Cfg { return typeof v === "object" && v !== null && typeof (v as any).n === "number"; }
const v: unknown = JSON.parse('{"n":3,"name":"x"}');
if (isCfg(v)) { v.n = 10; }
console.log((v as any).n, JSON.stringify(v));
