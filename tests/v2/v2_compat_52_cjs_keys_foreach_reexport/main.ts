// Named imports of a CommonJS module whose exports are copied from another module with `Object.keys(x).forEach(…)`
// (the re-export form of preconstruct and Babel that cjs-module-lexer recognizes; redux-saga/effects:
// `Object.keys(effects).forEach(function (k) { … Object.defineProperty(exports, k, { get … }) })`), through an ES
// module wrapper `export * from "./index.cjs.js"`.
// @ts-ignore
import { take, put, select, own, double, VERSION } from "rexp";
// @ts-ignore
import * as ns from "rexp";
console.log(JSON.stringify(take("A")), JSON.stringify(put({ type: "X" })), JSON.stringify(select((s: number) => s + 1)));
console.log(own(), double(21), VERSION);
console.log(Object.keys(ns).filter((k) => k != "module.exports").sort().join(","));
