// expect-error: error[TSN2011]: not supported yet: conversion from class Bag_e itself representation to class Box_e itself representation
// A generic class itself used as a value (yaml's `tag?.nodeClass ?? (isMap ? YAMLMap : YAMLSeq)`): one class record per set of type arguments, can't determine which one.
// Previously generated a nonexistent variable v_Box (illegal C).
class Box<T = unknown> {
  items: T[] = []
}
class Bag<T = unknown> {
  items: T[] = []
}
const K = [1].length > 2 ? Box : Bag
const b = new K()
console.log(b.items.length)
