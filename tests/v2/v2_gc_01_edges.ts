export {};
// Long-lived structures (promoted early) receive young objects many collections later: old-to-young edges through
// property stores, element stores, push, and cell stores (the card table must find all of them).
type Node = { id: number; tag: string; next: Node | null };
const table: Node[] = [];
for (let i = 0; i < 64; i++) table.push({ id: i, tag: "t" + i, next: null });
const slots: Node[] = [];
for (let i = 0; i < 32; i++) slots[i] = { id: -i, tag: "s", next: null };
const log: string[] = [];
let garbage = 0;
let last = "none";
const remember = (s: string) => { last = s + ":" + last.length; return last; };
for (let round = 0; round < 300; round++) {
  for (let i = 0; i < 64; i++) {
    const t = table[i];
    t.next = { id: round * 1000 + i, tag: t.tag + "/" + round, next: t.next };
    if (round % 7 === 0 && t.next !== null && t.next.next !== null) t.next.next.next = null;
  }
  slots[round % 32] = { id: round, tag: "r" + round, next: table[round % 64] };
  if (round % 10 === 0) log.push("round " + round);
  remember("x" + round);
  for (let j = 0; j < 40; j++) garbage += [j, "g" + j, { k: j }].length;
}
let check = 0, depth = 0;
for (let i = 0; i < 64; i++) {
  let n = table[i].next;
  while (n !== null) { check += n.id % 997; depth++; n = n.next; }
}
console.log(garbage, check, depth, last);
console.log(table[5].next, slots[3], log.length, log[29]);
function makeCounters(n: number) {
  const fs: (() => string)[] = [];
  for (let i = 0; i < n; i++) { let c = "c" + i; fs.push(() => { c = c + "+"; return c; }); }
  return fs;
}
const cs = makeCounters(50);
let total = 0;
for (let r = 0; r < 40; r++) for (let i = 0; i < cs.length; i++) total += cs[i]().length;
console.log(total, cs[7]());
