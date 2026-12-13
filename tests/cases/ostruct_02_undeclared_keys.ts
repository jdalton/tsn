// Open struct (declared fields plus `[k: string]: any`): undeclared keys read and written by name and by a runtime key, a runtime key
// that names a declared field, JSON output with the extra keys after the declared ones (insertion order), identity through an alias.
type Row = { id: number; score: number; [key: string]: any };
function make(i: number): Row {
  const r: Row = { id: i, score: (i * 7) % 5 };
  if (i % 2 === 0) r.label = "L" + i;
  r["tag"] = i % 3 === 0 ? "three" : "other";
  return r;
}
const rows: Row[] = [];
for (let i = 0; i < 6; i++) rows.push(make(i));
const alias = rows[2];
alias.extra = [1, 2];
for (const r of rows) console.log(r.id, r.score, r.label, r["tag"], r.missing === undefined, JSON.stringify(r));
const keys = ["id", "score", "label", "tag", "nope"];
for (const k of keys) console.log(k, JSON.stringify(rows[0][k]), JSON.stringify(rows[2][k]));
const k2 = "score";
rows[1][k2] = 42;
rows[1]["note"] = { deep: true };
console.log(rows[1].score, JSON.stringify(rows[1]), rows[1].note.deep);
const total = rows.reduce((s, r) => s + r.score, 0);
console.log(total, typeof rows[3].label, String(rows[4].label));
