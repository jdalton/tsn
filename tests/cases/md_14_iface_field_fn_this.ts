// A function with a declared `this` stored as a field of an interface-typed object literal, called as a method (mdast-util-from-markdown:
// the compile context `{ stack, enter, exit, buffer, resume, ... }` whose handlers call `this.enter(node, token)`).
interface Ctx { stack: string[]; enter(this: Ctx, s: string): undefined }
function enter(this: Ctx, s: string): undefined { this.stack.push(s); return undefined; }
const c: Ctx = { stack: [], enter };
c.enter("a");
type Handle = (this: Ctx, x: string) => undefined;
const h: Handle = function (x) { this.enter(x + "!"); return undefined; };
h.call(c, "b");
h.call({ stack: c.stack, enter: c.enter }, "c");
console.log(c.stack.join(","));
