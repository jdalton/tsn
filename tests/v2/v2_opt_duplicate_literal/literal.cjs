"use strict";
const writes = [];
function record(x) {
  writes.push(x);
  return { value: x };
}
function build(x) {
  return { name: record(1), options: record(2), fn: record(3), options: record(x) };
}
const a = build(4);
const b = build(5);
console.log(writes.join(","), Object.keys(a).join(","), a.name.value, a.options.value, a.fn.value, b.options.value);
a.more = record(6);
console.log(a.more.value, a.options.value, "more" in b, Object.keys(a).join(","));
const nested = { outer: { x: 1, x: 2, x: 3 } };
console.log(JSON.stringify(nested), ({ a: 10, b: 11, a: 12 }).a);
const spread = { ...{ name: "n", options: record(7), fn: 3 }, options: record(8) };
console.log(Object.keys(spread).join(","), spread.options.value, writes.join(","));
