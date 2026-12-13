export {};
// npm ESM packages compiled from their published JavaScript: exports conditions, subpaths, default / named / namespace
// imports, re-exports, live bindings, one instance per file, evaluation order
console.log("main start");
import greet, { add, name, helper, alias, bump, counter, more, fromDep, Box } from "esm-a";
import * as A from "esm-a";
import { helper as helper2 } from "esm-a/util";
import dep from "dep-b";

console.log(greet("you"), add(2, 3), name, more());
console.log(helper(), alias(), helper2(), A.helper());
console.log("counter", counter, bump(), counter, A.counter);
console.log(fromDep, dep.k, A.add(10, 20), A.default("ns"));
const b = new Box(4);
console.log(b.double(), b instanceof Box);
