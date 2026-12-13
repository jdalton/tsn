// bugs.md 12-04 (B): an overloaded generic function used as a value takes the declaration with the body.
function opt<T>(v: T): T | undefined;
function opt<T>(v: T, d: T): T;
function opt<T>(v: T, d?: T): T | undefined { return v ?? d; }
const ref: <T>(v: T) => T | undefined = opt;
console.log(ref(3), ref("s"), opt(null as number | null, 7));
const fs = [opt];
console.log(fs.length, typeof fs[0]);
