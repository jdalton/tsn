export {};
import * as umd from "umd";
import yam from "yam";
import sloppy from "sloppy";
console.log(Object.keys(umd.default).sort().join(), umd.default.twice(21));
console.log(yam.buf, yam.missing, yam.helper, yam.same, yam.type, yam.name, yam.len);
console.log(sloppy, (globalThis as any).sloppyMade);
