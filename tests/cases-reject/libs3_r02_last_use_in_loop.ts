// expect-error: error[TSN2011]: not supported yet: conversion from array of object representation to array of dynamic value representation
// On the second call in a loop, the original is still in use (in Node, the two Colls share the same array), so it can't be copied
class Coll<T> {
  docs: T[];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  add(d: T): void { this.docs.push(d); }
  count(): number { return this.docs.length; }
}
const list = [{ title: "a" }];
const cs: Coll<{ title: string }>[] = [];
for (let i = 0; i < 2; i++) cs.push(new Coll(list));
cs[0].add({ title: "b" });
console.log(cs[1].count());
const nums = new Coll<number>([5]);
const held: any = nums;
console.log(held.count());
