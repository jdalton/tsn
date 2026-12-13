// A freshly built array of objects (the function returns a freshly written array of object literals each time) passed to a generic class erased to one copy: both the array and its elements can be copied into the dynamic-value representation
function books() {
  return [
    { title: "a", author: { firstName: "J" }, tags: ["x", "y"] },
    { title: "b", author: { firstName: "K" }, tags: ["z"] },
  ];
}
class Box<T> {
  static version: string;
  docs: T[];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  size(): number { return this.docs.length; }
  first(): T { return this.docs[0]; }
  add(d: T): void { this.docs.push(d); }
}
Box.version = "1";
const b = new Box(books());
const c = new Box(books());
b.first().tags.push("w");
c.add({ title: "c", author: { firstName: "L" }, tags: [] });
const d: any = b;
console.log(d.size(), b.size(), c.size(), new Box([1, 2]).size(), Box.version);
console.log(b.first().tags.join(","), c.first().tags.join(","), c.docs[2].title, b.docs[1].author.firstName);
