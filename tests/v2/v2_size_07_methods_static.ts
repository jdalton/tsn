// Built-in methods named in the program, or in the string literal type of a computed key, are installed
// (src/emit_c.rs method_inits); a dictionary read by a string key (`counts[w]`) on a program's own object type does not
// keep every method (src/strip_scan.rs), and Object.prototype's methods stay reachable through it.
type Op = "trimStart" | "padEnd";
function apply(s: string, op: Op): string { return op === "padEnd" ? s[op](6, ".") : s[op](); }
console.log(apply("  x", "trimStart"), apply("ab", "padEnd"));
const counts: Record<string, number> = {};
for (const w of "a b a c b a".split(" ")) counts[w] = (counts[w] ?? 0) + 1;
console.log(counts, Object.keys(counts).length, typeof (counts as any)["hasOwnProperty"], "toString" in counts);
class Bag { items: number[] = []; add(x: number) { this.items.push(x); return this; } }
const b = new Bag().add(3).add(1).add(2);
const pick = <K extends keyof Bag>(o: Bag, k: K): Bag[K] => o[k];
console.log(pick(b, "items").slice().sort(), b.items.includes(2), [1, [2, [3]]].flat(2), "abc".at(-1), (255).toString(16));
console.log(([3, 1, 2] as any).toSorted(), Array.from({ length: 3 }, (_, i) => i * i), Number.isInteger(4), "a-b".replaceAll("-", "+"));
