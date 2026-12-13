// A class of a module imported only as a type, with no constructor of its own and a field initialized from a module constant
// (lib/classes/http.ts's HTTPParser: `maxHeaderPairs = MAX_HEADER_PAIRS`): the module never runs, so its constant is not
// generated, and the class is never constructed; the program still compiles and runs
import type { Parser } from "./parser.ts";

function describe(p: Parser | null): string {
  return p === null ? "no parser" : `parser max=${p.max}`;
}
console.log(describe(null));
