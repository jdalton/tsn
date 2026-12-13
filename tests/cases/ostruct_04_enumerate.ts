// Open struct enumerated by typed code: Object.keys / values / entries and for-in list the declared fields, then the keys added
// later (insertion order); `in` sees them; a key written twice keeps its first position.
type Rec = { name: string; n: number; [k: string]: unknown };
const recs: Rec[] = [];
for (let i = 0; i < 3; i++) {
  const r: Rec = { name: "r" + i, n: i };
  if (i > 0) r.first = i * 10;
  if (i > 1) r["second"] = "s";
  if (i > 0) r.first = i * 100;
  recs.push(r);
}
for (const r of recs) {
  const ks: string[] = [];
  for (const k in r) ks.push(k);
  console.log(Object.keys(r).join(","), ks.join(","), JSON.stringify(Object.values(r)), JSON.stringify(Object.entries(r)), "first" in r, "second" in r, "name" in r);
}
let sum = 0;
for (const r of recs) for (const [k, v] of Object.entries(r)) if (typeof v === "number" && k !== "n") sum += v;
console.log(sum);
