// Two copies of one name@version in node_modules (cnt 1.0.0 under usea and under useb; the top level has cnt 2.0.0): two
// modules in Node, each with its own state, loaded from its own path. The checker's package deduplication kept only the
// first copy's files in the program, so the second copy's require was refused (pdf-lib: pako; graphology: mnemonist).
// @ts-ignore
import * as a from "usea";
// @ts-ignore
import * as b from "useb";
// @ts-ignore
import * as top from "cnt";
console.log(a.tick(), a.tick(), b.tick(), a.tick(), b.tick(), top.next());
console.log(a.Box === b.Box, new a.Box() instanceof b.Box, a.twice === b.twice, a.twice(21), b.twice(4));
