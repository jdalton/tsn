// An old library's polyfill assigns a global built-in by name (`console = {...}` when typeof console is "undefined",
// `Proxy = undefined` in weak-map) inside a CommonJS file where only some functions say "use strict": the build refused
// the assignment (the file's mode was "mixed", so neither the sloppy nor the strict lowering was taken). The mode is now
// that of the function the assignment is in.
// @ts-ignore
import * as g from "gpatch";
console.log(g.ok);
console.log(g.setMissing(), g.sloppySet());
g.disableProxy();
console.log(typeof Proxy, typeof (globalThis as any).Proxy);
