export {};
// CommonJS packages: require (cached, one instance per real path, extension probing), circular require (partial
// exports), module.exports replacement, top-level this, the wrapper's bindings; ESM import of CommonJS (default =
// module.exports, named exports found statically, namespace import), evaluation order
console.log("main start");
import cjsA, { add, name, same, twice, cyc, calls, version } from "cjs-a";
import * as A from "cjs-a";
import hello, { extra } from "cjs-b";

console.log(add(1, 2), name, same, twice(5), twice(6), calls(), cyc);
console.log(cjsA.name, A.add(3, 4), A.name, hello("w"), extra, hello.extra);
console.log(version);
