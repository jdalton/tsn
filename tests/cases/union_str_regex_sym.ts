// A union of string | RegExp | symbol.
const GLOBSTAR = Symbol("globstar **");
type Part = string | RegExp | typeof GLOBSTAR;
function show(p: Part): string {
  if (typeof p === "string") return "s:" + p;
  if (p === GLOBSTAR) return "**";
  return "re:" + p.source + "/" + p.flags;
}
const parts: Part[] = ["a", /b+/g, GLOBSTAR, new RegExp("c", "i")];
console.log(parts.map(show).join(" "));
function match(p: Part, s: string): boolean {
  if (p instanceof RegExp) return p.test(s);
  if (typeof p === "string") return p === s;
  return true;
}
console.log(match(/^x/, "xyz"), match("q", "q"), match(GLOBSTAR, "any"), match(/z$/, "abc"));
