// CommonJS modules whose export object is module.exports (the shapes of ms / escape-html / bytes / json-stringify-safe / ini):
// an ES module's default import is module.exports; named imports are the names Node's static analysis finds.
import measure from "./lib/measure.js";
import fmtJs from "./lib/fmt.js";
import safeJs from "./lib/safe.js";
import table, { encode } from "./lib/table.js";
import ctr from "./lib/counter.js";
import guarded from "./lib/guarded.js";

console.log(measure(42), measure("abcd"), measure(true));
type Fmt = ((n: number) => string) & { format(n: number): string; parse(s: string): number };
const fmt = fmtJs as unknown as Fmt;
console.log(fmt(3), fmt.format(4), fmt.parse("<7>"));
type Safe = ((o: unknown) => string) & { getSerialize(): string };
const safe = safeJs as unknown as Safe;
console.log(safe({ a: 1, b: [2, 3] }), safe.getSerialize());
console.log(table.encode(["a", "b"]), table.decode("x,y").length, encode(["q", "r"]), table.sep);
console.log(ctr.next(), ctr.next(), ctr.peek());
console.log(guarded("g"));
