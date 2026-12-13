// Bug (bug9 report): after creating an array in a function, sorting (or reverse, fill), and returning the result, the caller receives already-returned memory.
interface Item { name: string; rank: number }

function sortedNumbers(): number[] {
  const items = [5, 3, 9, 1];
  const ordered = items.sort((a, b) => a - b);
  return ordered;
}
function reversedWords(n: number): string[] {
  const words: string[] = [];
  for (let i = 0; i < n; i++) words.push("w" + i);
  return words.reverse();
}
function ranked(n: number): Item[] {
  const list: Item[] = [];
  for (let i = 0; i < n; i++) list.push({ name: "item" + i, rank: (i * 7) % 5 });
  const out = list.sort((a, b) => a.rank - b.rank || a.name.length - b.name.length);
  return out;
}
function filled(n: number): number[] {
  const xs = [0, 0, 0, 0, 0, 0];
  return xs.fill(n, 1, 4);
}
function chained(): Map<string, number> {
  const m = new Map<string, number>();
  return m.set("a", 1).set("b", 2);
}

let checksum = 0;
for (let round = 0; round < 50; round++) {
  const a = sortedNumbers();
  const b = reversedWords(4 + (round % 3));
  const c = ranked(6);
  const d = filled(round);
  const e = chained();
  // Allocate something else in between to consume the just-returned memory.
  const noise = [round, round + 1, round + 2].map((x) => "n" + x);
  checksum += a[0] + a[3] + b[0].length + c[0].rank + c[5].rank + d[2] + (e.get("b") ?? 0) + noise.length;
}
console.log(checksum, sortedNumbers().join(","), reversedWords(3).join(","), ranked(4).map((i) => i.name + ":" + i.rank).join(" "), filled(7).join(""), chained().size);
