export {};
// require() of built-in modules from a CommonJS package: the built-in's exports object (one per module, `node:` or
// not), the default export when the implementation has one (process)
import { info, same, proc } from "cjs-c";
console.log(info(), same, proc === process);
