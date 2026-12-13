// fuse.js: the erased generic class keeps the array passed in and later pushes into it; the argument is a local array not used afterwards (copying one out is indistinguishable)
class Coll<T> {
  docs: T[];
  constructor(docs: ReadonlyArray<T>) {
    this.docs = docs as T[];
  }
  add(d: T): void {
    this.docs.push(d);
  }
  get(i: number): T {
    return this.docs[i];
  }
  count(): number {
    return this.docs.length;
  }
  static version: string;
}
Coll.version = "1.0";
const registry: any[] = [];
registry.push(Coll); // The generic class itself used as a value: erased to one copy
const list = [
  { title: "a", n: 1 },
  { title: "b", n: 2 },
];
console.log(list.length, list[0].title);
const c = new Coll(list);
c.add({ title: "c", n: 3 });
console.log(c.count(), c.get(2).title, c.get(0) === c.get(0));
console.log(typeof registry[0], Coll.version);
const nums = new Coll<number>([5]);
nums.add(6);
console.log(nums.count(), nums.get(1));
const held: any = nums; // An instance of the generic class passed to any: erased to one copy
console.log(held.count());
