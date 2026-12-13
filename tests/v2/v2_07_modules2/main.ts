import * as lib from "./lib.ts";
import greet from "./def_fn.ts";
import table from "./def_expr.ts";
import triple from "./def_anon.ts";
import Box from "./def_class.ts";
import { default as t2 } from "./def_expr.ts";

console.log(lib.n, lib.inc(), lib.n, lib.obj.k);
const f = lib.inc;
console.log(f(), lib.n);
const k = new lib.K(21);
console.log(k.twice, k instanceof lib.K);
console.log(greet("v2"), greet.name);
console.log(table, table === t2, table.a + table.b);
console.log(triple(4), triple.name);
const b = new Box(3);
console.log(b.area(), Box.name, b);
