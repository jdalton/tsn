// Error.captureStackTrace(e, constructor): in Node it only affects the shape of stack text generated later (dropping the frames above the constructor).
// After tsn compiles to C it cannot produce the same stack text as V8, so reading .stack reports "not supported yet" explicitly at compile time,
// so this function has no observable effect: it evaluates the arguments left to right, and the result is no value (undefined).
const e = new Error("boom");
const r = Error.captureStackTrace(e, f);
console.log(e.message, e.name, r === undefined);
function f(): void {
  // Only serves as the second argument to captureStackTrace.
}
// Without the second argument.
console.log(Error.captureStackTrace(e) === undefined, e.message, String(e));
// The arguments' side effects still happen, and left to right.
const calls: string[] = [];
const mk = (n: string): Error => {
  calls.push(n);
  return new Error(n);
};
Error.captureStackTrace(mk("第一个"), mk2);
function mk2(): void {
  calls.push("第二个");
}
console.log(calls.join(","));
// A custom error subclass also works (construction, message, name and instanceof are all unaffected).
class MyErr extends Error {
  code: number;
  constructor(m: string, c: number) {
    super(m);
    this.code = c;
    this.name = "MyErr";
  }
}
const me = new MyErr("bad", 42);
Error.captureStackTrace(me, MyErr);
console.log(me.message, me.name, me.code, me instanceof MyErr, me instanceof Error);
const plain: Error = me;
console.log(plain.message, plain.name);
// After the call, message is still the original.
const e2 = new Error("还是我");
Error.captureStackTrace(e2, mk2);
console.log(e2.message);
