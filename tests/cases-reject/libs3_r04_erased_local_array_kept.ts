// expect-error: error[TSN2011]: not supported yet: conversion from array of dynamic value representation to array of object representation
// A generic class erased to one copy has a method returning a local array that's also stored into this.last: what the call site gets is not a unique reference,
// can't be copied into the call site's representation (after copying, b.last and the result would be separate), must be explicitly rejected
function books() {
  return [{ title: "a" }, { title: "b" }];
}
class Box<T> {
  static version: string;
  docs: T[];
  last: T[] = [];
  constructor(docs: ReadonlyArray<T>) { this.docs = docs as T[]; }
  pick(): T[] {
    const out: T[] = [];
    for (const d of this.docs) out.push(d);
    this.last = out;
    return out;
  }
}
Box.version = "1";
const b = new Box(books());
const d: any = b;
const got = b.pick();
got.push({ title: "c" });
console.log(got.length, b.last.length, d === b);
