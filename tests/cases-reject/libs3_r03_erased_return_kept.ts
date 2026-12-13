// expect-error: error[TSN2011]: conversion between two kinds of array of object is not supported yet: the object fields inside differ or are stored differently, and the container is shared by both sides so it cannot be copied
// An erased generic class's method returns an array it also keeps itself (this.last): later mutated inside the class, the copy the call site got must also see it, so it can't be copied
interface Res<T> { item: T; refIndex: number }
class Coll<T> {
  docs: T[];
  last: Res<T>[] = [];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  all(): Res<T>[] {
    const out: Res<T>[] = this.docs.map((item, refIndex) => ({ item, refIndex }));
    this.last = out;
    return out;
  }
  bump(): void { for (const r of this.last) r.refIndex += 10; }
}
const nums = new Coll<number>([5]);
const held: any = nums;
const c = new Coll([{ title: "a" }, { title: "b" }]);
const rs = c.all();
c.bump();
console.log(rs.map((r) => r.refIndex).join(), held.all().length);
