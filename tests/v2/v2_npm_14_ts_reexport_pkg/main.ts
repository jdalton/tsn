export {};
import { a, B, c, bee, own } from "./lib.ts";
import * as L from "./lib.ts";
console.log(a(), new B().name(), c, bee(), own);
console.log(L.a(), L.c, Object.keys(L).join(","), L, L.over(1));
import("./lazy.ts").then((m) => console.log(m.lazyA(), m.own, new m.B().name(), Object.keys(m).join(",")));
