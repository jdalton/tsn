export {};
// Timed version of tests/v2/v2_gc_01_edges.ts / _03_strings.ts (bench/v2gc/run.sh): a long-lived table that keeps receiving
// young objects (old-to-young edges), short-lived arrays, objects and strings, closures over mutated cells.
type Node = { id: number; tag: string; next: Node | null };
const N = 2000, ROUNDS = 1500;
const table: Node[] = [];
for (let i = 0; i < N; i++) table.push({ id: i, tag: "t" + i, next: null });
let garbage = 0;
let last = "none";
const remember = (s: string) => { last = s + ":" + last.length; return last; };
for (let round = 0; round < ROUNDS; round++) {
  for (let i = 0; i < N; i++) {
    const t = table[i];
    t.next = { id: round * 1000 + i, tag: "n" + round, next: t.next };
    if (round % 8 === 0 && t.next !== null && t.next.next !== null) t.next.next.next = null;
  }
  remember("x" + round);
  for (let j = 0; j < 400; j++) garbage += [j, "g" + j, { k: j }].length;
}
let check = 0, depth = 0;
for (let i = 0; i < N; i++) {
  let n = table[i].next;
  while (n !== null) { check += n.id % 997; depth++; n = n.next; }
}
console.log(garbage, check, depth, last);
let s = "";
const words: string[] = [];
for (let i = 0; i < 200000; i++) { s = "w" + (i % 1000) + s.length; if (i % 100 === 0) words.push(s); }
console.log(words.length, words.join(",").length);
