// fuse.js's Fuse.search: a method of the erased generic class returns a freshly built array (a local variable first map then slice; or mapped out in another function),
// The element representation expected at the call site is different: copy one
interface Res<T> { item: T; refIndex: number; score?: number }
function format<T>(idx: number[], docs: T[], withScore: boolean): Res<T>[] {
  return idx.map((i) => {
    const data: Res<T> = { item: docs[i], refIndex: i };
    if (withScore) data.score = i / 10;
    return data;
  });
}
class Coll<T> {
  docs: T[];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  all(limit: number): Res<T>[] {
    let out: Res<T>[] = this.docs.map((item, refIndex) => ({ item, refIndex }));
    if (limit > -1) out = out.slice(0, limit);
    return out;
  }
  pick(idx: number[]): Res<T>[] {
    return format(idx, this.docs, true);
  }
}
const nums = new Coll<number>([5]);
const held: any = nums; // An instance of the generic class passed to any: erased to one copy
const c = new Coll([{ title: "a" }, { title: "b" }, { title: "c" }]);
for (const r of c.all(2)) console.log(r.item.title, r.refIndex);
for (const r of c.pick([2, 0])) console.log(r.item.title, r.refIndex, r.score);
console.log(held.all(-1).length);
