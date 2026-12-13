// A method of the generic class erased to one copy returns a local new array (elements are the original documents), and the call site stores the result in a top-level variable:
// The array itself has no other references, so it can be copied into the call site's representation; the elements are still the original objects (changes are visible on both sides)
function books() {
  return [
    { title: "a", tags: ["x"] },
    { title: "b", tags: ["y", "z"] },
    { title: "c", tags: [] as string[] },
  ];
}
class Box<T> {
  static version: string;
  docs: T[];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  pick(pred: (d: T, i: number) => boolean = () => false): T[] {
    const out: T[] = [];
    for (let i = 0; i < this.docs.length; i++) {
      if (pred(this.docs[i], i)) out.push(this.docs[i]);
    }
    return out;
  }
}
Box.version = "1";
const b = new Box(books());
const d: any = b;
const got = b.pick((x) => x.tags.length > 0);
got[0].tags.push("w");
console.log(got.map((x) => x.title).join(","), b.docs[0].tags.join(","), b.pick().length, d === b);
