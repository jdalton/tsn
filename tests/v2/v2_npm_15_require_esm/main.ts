export {};
import cj from "cj";
// the same ES module is also imported statically, after the CommonJS file that require()s it: it runs once, at the require
import supports, { level, bump } from "es";
console.log(cj.same, cj.keys, cj.def, cj.level, cj.live(), cj.live(), cj.tag);
console.log(supports(), level, bump());
