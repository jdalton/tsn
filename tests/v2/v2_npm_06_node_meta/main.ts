// import.meta (typed by @types/node): url / filename / dirname of each module, import.meta.resolve of packages, relative files and built-ins
import { where } from "./sub/other.ts";
import { pkgWhere } from "metapkg";

const tail = (s: string) => s.split("/").slice(-3).join("/");
console.log(tail(import.meta.url), import.meta.url.startsWith("file:///"));
console.log(tail(import.meta.filename), tail(import.meta.dirname));
console.log(import.meta.dirname + "/main.ts" === import.meta.filename);
console.log("file://" + import.meta.filename === import.meta.url);
console.log(where());
console.log(pkgWhere());
console.log(tail(import.meta.resolve("metapkg")));
console.log(tail(import.meta.resolve("./sub/other.ts")));
console.log(import.meta.resolve("node:fs"), import.meta.resolve("path"));
console.log(import.meta.url.endsWith("/main.ts") ? "entry" : "not entry");
