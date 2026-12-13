// Function identity through a heterogeneous tuple (docs/bugs.md, w-outl): reading a function back out of a [fn, string] tuple
// must give the same function value as the one stored (=== with the plain function, both orders, through a variable, in a Set).
type Rgb = { r: number; g: number; b: number };
type Parser = [(s: string) => Rgb | null, string];
const hex = (s: string): Rgb | null => (s[0] === "#" ? { r: 1, g: 2, b: 3 } : null);
const named = (s: string): Rgb | null => (s === "red" ? { r: 15, g: 0, b: 0 } : null);
const parsers: Parser[] = [[hex, "hex"], [named, "name"]];
console.log(parsers[0][0] === hex, hex === parsers[0][0], parsers[1][0] === hex, parsers[0][0] !== named);
const f = parsers[1][0];
console.log(f === named, f === parsers[1][0], f !== hex);
const seen: Array<(s: string) => Rgb | null> = [];
for (const p of parsers) if (!seen.includes(p[0])) seen.push(p[0]);
console.log(seen.length, seen[0] === hex, seen.indexOf(named));
const pair: [(s: string) => Rgb | null, number] = [named, 1];
console.log(pair[0] === named, pair[0] === parsers[1][0], JSON.stringify(pair[0]("red")));
