// 期望运行时报错：Uncaught TsnUnsupportedError: not supported by tsn: loading a WebAssembly module (new WebAssembly.Module) (main.ts:7)
// 退出码：1
// Unguarded: the error ends the program as any uncaught error does (stdout written so far is kept).
console.log("before");
const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
const n = bytes.length;
const m = new WebAssembly.Module(bytes);
console.log("after", n, typeof m);
