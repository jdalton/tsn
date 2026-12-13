export {};
// markdown-it: a namespace import stored in an object literal by its shorthand name
import * as nsp from "nsp";
import * as path from "node:path";
import * as own from "./own.ts";
const lib = { nsp, path, own, other: nsp };
console.log(typeof lib.nsp.encode, lib.nsp.encode("a b"), lib.nsp === lib.other, lib.nsp.tag);
console.log(lib.path.basename("/a/b.txt"), lib.own.one, Object.keys(lib.own).join());
