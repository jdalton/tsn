import { debuglog, debug } from "node:util";
import util from "node:util";
const d = debuglog("foo", (fn) => console.log("cb", typeof fn));
console.log(typeof d, d.enabled, Object.keys(d), typeof util.debuglog, debug === debuglog);
d("hello %d", 1);
d("again");
const h = util.debuglog("http");
console.log(h.enabled);
h("x");
