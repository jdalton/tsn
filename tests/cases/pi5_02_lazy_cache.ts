// Index-based lazy caching (marked's cachedIndentRegex): `let v = cache[i]; if (!v) { v = create(); cache[i] = v; }`.
// By type, cache[i] definitely has a value, but the first read is actually out-of-bounds undefined; the immediately following if handles the no-value case.
function cachedIndentRegex(createRegex: (indent: number) => RegExp) {
  const cache: RegExp[] = [];
  return (indent: number) => {
    const cacheIndex = Math.max(0, Math.min(3, indent - 1));
    let regex = cache[cacheIndex];
    if (!regex) {
      regex = createRegex(cacheIndex);
      cache[cacheIndex] = regex;
    }
    return regex;
  };
}
let made = 0;
const begin = cachedIndentRegex((indent: number) => { made++; return new RegExp(`^ {0,${indent}}>`); });
console.log(begin(3).test("  > q"), begin(3).test("     > q"), begin(1).source, begin(9).source, made);

class Node2 { name: string; constructor(name: string) { this.name = name; } }
const nodes: Node2[] = [];
function get(i: number): Node2 {
  let n = nodes[i];
  if (n === undefined) {
    n = new Node2("n" + i);
    nodes[i] = n;
  }
  return n;
}
console.log(get(2).name, get(0).name, get(2) === get(2), nodes.length);
function find(i: number): string {
  const n = nodes[i];
  if (!n) return "none";
  return n.name;
}
console.log(find(0), find(1), find(5));
