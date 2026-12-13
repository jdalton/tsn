export {};
// Function.prototype.toString of built-in-module classes that are JavaScript in Node too: source text, not the native
// form (the text is tsn's own implementation: docs/known-differences.md); typed arrays stay native
const native = /^function [A-Za-z_$][\w$]*\(\) \{ \[native code\] \}$/u;
const ts = Function.prototype.toString;
for (const c of [Blob, File, URL, TextEncoder, AbortController]) console.log(c.name, ts.call(c).startsWith(`class ${c.name}`), native.test(ts.call(c)));
for (const c of [Uint8Array, ArrayBuffer, DataView, Map, Promise]) console.log(c.name, native.test(ts.call(c)));
