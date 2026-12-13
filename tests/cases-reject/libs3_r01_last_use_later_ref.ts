// expect-error: error[TSN2011]: not supported yet: conversion from array of object representation to array of dynamic value representation
// An erased generic class keeps the array and pushes; after the call, list is still used (in Node, list also grew), so it can't be copied
class Coll<T> {
  docs: T[];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  add(d: T): void { this.docs.push(d); }
  count(): number { return this.docs.length; }
}
const list = [{ title: "a" }];
const c = new Coll(list);
c.add({ title: "b" });
console.log(c.count(), list.length);
const nums = new Coll<number>([5]);
const held: any = nums;
console.log(held.count());
