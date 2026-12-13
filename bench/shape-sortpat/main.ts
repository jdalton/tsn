// Shape-only (no tsconfig.json: not a compare workload). See tests/cases/outl_02_sort_pattern_params_dict.ts (same program) and
// codegen/patadapt.rs: the comparators decode only their destructured keys; Object.assign as a statement converts nothing back.
// Sorting dictionaries (objects that got extra keys by Object.assign) with a fixed comparator whose parameters are object
// destructurings typed by another object type: only the destructured keys are read (codegen/patadapt.rs). Also: Object.assign as
// a statement into such an object, the copies of a struct into a dictionary (shaped), an optional destructured key.
type Scored = { score: number; label?: string; terms?: string[] };
type Result = { id: any; score: number; terms: string[]; match: Record<string, number[]>; [key: string]: any };
const byScore = ({ score: a }: Scored, { score: b }: Scored) => b - a;
function byLabel({ label, score }: Scored, { label: l2, score: s2 }: Scored): number {
  const x = label ?? "~", y = l2 ?? "~";
  return x < y ? -1 : x > y ? 1 : s2 - score;
}
const stored = new Map<number, Record<string, unknown>>();
for (let i = 0; i < 12; i++) stored.set(i, i % 3 === 0 ? { label: "L" + (i % 4), extra: i } : { extra: -i });
function search(n: number, how: number): Result[] {
  const results = [];
  for (let i = 0; i < n; i++) {
    const result = { id: i, score: (i * 7) % 5, terms: ["t" + i], match: { ["k" + i]: [i] } };
    Object.assign(result, stored.get(i));
    results.push(result);
  }
  if (how === 0) results.sort(byScore);
  else if (how === 1) results.sort(byLabel);
  else results.sort(({ score: a }: Scored, { score: b }: Scored) => a - b);
  return results;
}
const r0 = search(12, 0);
console.log(r0.map((r) => r.id + ":" + r.score).join(" "));
console.log(JSON.stringify(r0[0]), Object.keys(r0[3]).join(","));
console.log(search(12, 1).map((r) => r.id + ":" + (r.label ?? "-")).join(" "));
console.log(search(10, 2).map((r) => r.id).join(","));
