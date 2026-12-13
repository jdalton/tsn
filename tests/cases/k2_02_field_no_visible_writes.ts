// K2: a field with no visible writes (the value comes from another type via `as unknown as`, fuse.js's sortFn) cannot be treated as Int;
// the same for a field of a type with an index signature (minisearch's SearchResult, libs3_17)
type Cmp = (a: { score: number; idx: number }, b: { score: number; idx: number }) => number;
const byScore = (a: { score: number; idx: number }, b: { score: number; idx: number }): number =>
  a.score === b.score ? (a.idx < b.idx ? -1 : 1) : a.score < b.score ? -1 : 1;
interface Res { item: string; score: number; refIndex: number }
const rs: Res[] = [
  { item: "a", score: 0.37333333333333329, refIndex: 0 },
  { item: "b", score: 0.25, refIndex: 1 },
  { item: "c", score: 0.25, refIndex: 2 },
];
const withIdx = rs.map((r) => ({ item: r.item, score: r.score, idx: r.refIndex }));
withIdx.sort(byScore as unknown as Cmp);
console.log(withIdx.map((r) => r.item + ":" + r.score).join(" "));
type R = { id: number; score: number; [k: string]: unknown };
function top(): R[] {
  const out = [];
  for (const k of [1, 2, 3]) out.push({ id: k, score: k * 1.5 });
  return out;
}
const diff = (a: R, b: R): number => b.score - a.score;
console.log(top().sort(diff).map((r) => r.score).join(","));
