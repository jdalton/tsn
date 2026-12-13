// A built-in module whose evaluation reads a global another built-in module defines (lib/node/internal/http.ts
// builds a Uint8Array table at module init; Uint8Array is lib's): the provider runs first (an import edge, src/compile.rs
// module_order), whatever else the program loads and in whatever order. The program itself never names Uint8Array.
import { validateHeaderName } from "node:http";
import { EventEmitter } from "node:events";
const e = new EventEmitter();
e.on("x", (v: string) => {
  try {
    validateHeaderName(v);
    console.log("valid", v);
  } catch (err: any) {
    console.log(err.code, err.message);
  }
});
e.emit("x", "x-request-id");
e.emit("x", "bad name");
console.log(typeof process.version);
