// a regular expression literal used only as the pattern of replace / replaceAll / match / search: one object per site
// may serve every evaluation — nothing may tell (lastIndex, identity through a user method, recursion, nested evaluation)
const out: string[] = [];
function unesc(s: string): string {
  return s.replace(/\\([^\/])/g, "$1").replace(/\[([^\/\\])\]/g, "$1");
}
function words(s: string): string[] | null { return s.match(/\w+/g); }
function first(s: string): number { return s.search(/[aeiou]/); }
function one(s: string): RegExpMatchArray | null { return s.match(/(\d+)-(\d+)/); }
function all(s: string): string { return s.replaceAll(/o/g, "0"); }
for (const s of ["a\\*b[c]", "[x]\\y", "", "plain", "\\\\"]) out.push(unesc(s));
for (let i = 0; i < 3; i++) { out.push(JSON.stringify(words("ab cd " + i))); out.push(String(first("xyz" + "uo".slice(i)))); }
out.push(JSON.stringify(one("x 12-34 y")), JSON.stringify(one("none")), all("foo boo"));
// the replacer evaluates the same site again (recursion)
function nest(s: string, d: number): string {
  return s.replace(/<(\w+)>/g, (_m: string, w: string) => d < 3 ? "[" + nest("<" + w + "x>", d + 1) + "]" : w);
}
out.push(nest("a<b>c<d>", 0));
// a replacement whose toString runs the same site
function tw(s: string, r: unknown): string { return s.replace(/a/g, r as string); }
const rep = { toString() { return tw("aaa", "b") + "!"; } };
out.push(tw("xaxa", rep));
// a receiver that is not a string: its own replace / match get a RegExp; keep each one
const seen: RegExp[] = [];
const fake = { replace(re: RegExp, _r: string) { seen.push(re); re.lastIndex = 7; return "fake"; }, match(re: RegExp) { seen.push(re); return null; } };
function viaAny(o: any): string { return o.replace(/q/g, "Q") + String(o.match(/m/)); }
out.push(viaAny(fake), viaAny(fake), viaAny("qmq"), viaAny(fake));
out.push(String(seen.length), String(seen[0] !== seen[2]), String(seen[0].lastIndex), String(seen[1].lastIndex), String(seen[0] instanceof RegExp), seen[0].source, seen[0].flags);
// lastIndex as a new literal has it, also after a call that left it elsewhere on a different object
function g(s: string): string { const m = s.match(/z/g); return m ? m.join("") : "-"; }
out.push(g("zaz"), g("q"), g("zzz"));
console.log(out.join("\n"));
