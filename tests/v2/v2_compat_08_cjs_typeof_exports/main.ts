export {};
// crc-32's wrapper: a CommonJS file with no `exports.x =` / `require()` of its own tests `typeof exports` and hands
// `exports` to a factory. `typeof` of the wrapper's names is about the wrapper's bindings, not the global object.
import CRC32 from "crc";
console.log(typeof (CRC32 as any).buf, Object.keys(CRC32).sort().join(), CRC32.seen);
