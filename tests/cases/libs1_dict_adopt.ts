// A variable without a type annotation whose initial value is Object.create(null), passed only as some dictionary: stored as that dictionary, and things written inside the function stay in the same dictionary
type St = { d: boolean; n: number };
type Rec = { [k: string]: St };
function mark(m: Rec, k: string): void {
  if (!(k in m)) m[k] = { d: false, n: 0 };
  m[k].n++;
}
function run(keys: string[]) {
  let meta = Object.create(null);
  let m = meta;
  for (const k of keys) {
    mark(m, k);
    mark(meta, k);
  }
  const out: string[] = [];
  for (const k in meta) out.push(k + "=" + (meta[k] as St).n);
  return out.join(",");
}
console.log(run(["a", "b", "a"]));
