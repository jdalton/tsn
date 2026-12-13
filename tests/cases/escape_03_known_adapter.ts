// docs/REPORT-escape.md (codegen/knownadapt.rs): a known comparator whose object parameters are only read gets an adapter that
// converts just the read fields of each dictionary element, without allocating; comparators that keep or write their parameter
// get the full copy. Output must not change either way.
type Scored = { score: number; label?: string; tags?: string[] };
const byScore = ({ score: a }: Scored, { score: b }: Scored) => b - a;
function byLabel(x: Scored, y: Scored): number {
  const l = x.label ?? "", r = y.label ?? "";
  return l < r ? -1 : l > r ? 1 : x.score - y.score;
}
const kept: Scored[] = [];
const keeping = (x: Scored, y: Scored) => {
  if (kept.length < 3) kept.push(x);
  return x.score - y.score;
};
type Result = { id: number; score: number; [key: string]: any };
function build(n: number): Result[] {
  const rows: Result[] = [];
  for (let i = 0; i < n; i++) {
    const r: Result = { id: i, score: (i * 37) % 11 };
    if (i % 3 === 0) r.label = "L" + (i % 5);
    if (i % 4 === 0) r.tags = ["t" + i, "u"];
    rows.push(r);
  }
  return rows;
}
const show = (rs: Result[]) => rs.map((r) => `${r.id}:${r.score}${r.label ?? ""}`).join(" ");
const r1 = build(40);
r1.sort(byScore);
console.log(show(r1));
const r2 = build(40);
r2.sort(byLabel);
console.log(show(r2));
const r3 = build(40);
r3.sort(keeping);
console.log(show(r3));
console.log(kept.map((k) => `${k.score}/${k.label}/${JSON.stringify(k.tags)}`).join(" "));
let calls = 0;
const counting = function (p: Scored, q: Scored): number {
  calls++;
  return p.score === q.score ? 0 : p.score < q.score ? 1 : -1;
};
const r4 = build(10);
r4.sort(counting);
console.log(show(r4), calls > 0);
