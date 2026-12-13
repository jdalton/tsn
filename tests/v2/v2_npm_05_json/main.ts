// JSON modules (import with { type: "json" }): one object per file, shared by every importer, mutable;
// a JS package's `export default name`
import data from "./data/models.json" with { type: "json" };
import again from "./data/models.json" with { type: "json" };
import { info, same } from "./lib.ts";
import greet from "jsdef";

console.log(data);
console.log(data === again, same(data));
console.log(Object.keys(data));
console.log(data.a.list.length, data.a.list[2], typeof data.a.list[6]);
info();
data.b.name = "changed";
info();
console.log(JSON.stringify(data.a));
console.log(greet("x"));
