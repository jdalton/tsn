// re.exec results that die in the calling function are allocated in its region (src/codegen/reexectier.rs);
// ones that escape (returned, stored, captured) must stay valid after the call returns.
const word = /(\w+)-(\d+)?/;
function groupOf(s: string, g: number): string {
  const m = word.exec(s);
  if (!m) return "none";
  return (m[g] ?? "undef") + "@" + m.index + "/" + m.length + ":" + m.input.length;
}
function keep(s: string): RegExpExecArray | null {
  const m = word.exec(s);
  return m;
}
const saved: RegExpExecArray[] = [];
function store(s: string): void {
  const m = word.exec(s);
  if (m) saved.push(m);
}
function later(s: string): () => string {
  const m = word.exec(s);
  return () => (m ? m[0] + "|" + m[1] : "-");
}
function enhanced(s: string): any {
  const m = word.exec(s);
  if (!m) return null;
  const r: any = {};
  r[0] = m[0]; r.index = m.index; r.input = m.input;
  return r;
}
let acc = "";
for (let i = 0; i < 200; i++) acc = groupOf("  item-" + i + " rest of a longer subject string", i % 3);
console.log(acc, groupOf("nothing here!", 1), groupOf("x-", 2));
const k1 = keep("alpha-1"), k2 = keep("beta-22");
const junk: string[] = [];
for (let i = 0; i < 100; i++) junk.push(groupOf("w-" + i, 1));
console.log(k1 ? k1[0] : "", k1 ? k1[1] : "", k2 ? k2[2] : "", k2 ? k2.index : -1, junk.length);
store("gamma-3 a long tail so the subject is not inline"); store("delta-"); groupOf("eps-5", 1);
console.log(saved.map(m => m[0] + "," + m[1] + "," + (m[2] ?? "undefined") + "," + m.index).join(" "));
const f = later("zeta-9 and more text after it");
groupOf("eta-1", 0);
console.log(f(), JSON.stringify(enhanced("theta-7 long long long subject text")));
