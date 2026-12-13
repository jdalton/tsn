// The expando side table (fields attached to built-in objects: arrays & { links }, and the records of tsn_dec_extra). GC build:
// the table holds its objects weakly, so most of these arrays die and their memory is reused; a new array at a reused address
// must not see a dead array's field, a live one still sees its own. fuse.js pattern too: a comparator typed for a narrower object,
// passed through `as unknown as`, decodes both arguments on every comparison (each decoded copy gets a record).
type LA = number[] & { links?: string };
type Full = { idx: number; item: string; matches: number[]; score: number };
const narrow = (x: { score: number; idx: number }, y: { score: number; idx: number }): number =>
  x.score === y.score ? x.idx - y.idx : x.score - y.score;
const cmp = narrow as unknown as (x: Full, y: Full) => number;

const keep: LA[] = [];
let h = 0;
let stale = 0;
for (let round = 0; round < 120; round++) {
  const rs: Full[] = [];
  for (let i = 0; i < 400; i++) rs.push({ idx: i, item: "it" + i, matches: [i, round], score: ((i * 7919 + round) % 97) / 97 });
  rs.sort(cmp);
  h = (h * 31 + rs[0].idx + rs[rs.length - 1].idx) >>> 0;
  for (let i = 0; i < 200; i++) {
    const a = [i, round] as LA;
    a.links = "L" + round + "-" + i;          // recorded, then (mostly) dies
    const f = [round] as LA;                  // never gets the field
    if (f.links !== undefined) stale++;
    h = (h * 31 + a.links.length + a.length) >>> 0;
    if (round % 40 === 0 && i < 3) keep.push(a);
  }
}
console.log(h, stale);
for (const a of keep) console.log(a.join(","), a.links);
