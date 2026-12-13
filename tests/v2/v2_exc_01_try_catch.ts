export {};
// throw / catch / finally, catch bindings, exceptions crossing calls, Error objects
function fail(msg: string): number {
  throw new Error(msg);
}
function safeDiv(a: number, b: number): number {
  if (b === 0) throw new RangeError("division by zero: " + a);
  return a / b;
}
try {
  fail("first");
  console.log("not reached");
} catch (e: any) {
  console.log("caught", e.message, e.name, e instanceof Error, e instanceof RangeError);
}
for (let i = 0; i < 3; i++) {
  try {
    console.log("div", safeDiv(10, 2 - i));
  } catch (e: any) {
    console.log("err", e.name, e.message, String(e), `${e}`, e instanceof RangeError, e instanceof Error);
  } finally {
    console.log("finally", i);
  }
}
// catch without a binding; a variable assigned in try is seen in catch and after
let x = 1;
try {
  x = 2;
  fail("x");
  x = 3;
} catch {
  console.log("no binding, x =", x);
}
console.log("after, x =", x);
// rethrow and nested handlers
function layer(n: number): string {
  try {
    if (n > 0) return layer(n - 1) + "+" + n;
    throw new TypeError("bottom");
  } catch (e: any) {
    if (n < 2) throw e;
    return "handled at " + n + ": " + e.message;
  }
}
console.log(layer(3));
// thrown non-Error values
const vals: any[] = [1, "two", null, undefined, { k: 3 }, [4, 5], true];
for (let i = 0; i < vals.length; i++) {
  try {
    throw vals[i];
  } catch (v) {
    console.log("threw", v, typeof v);
  }
}
// Error properties and toString
const e1 = new Error("with message");
const e2 = new Error();
const e3 = new TypeError("t", { cause: e1 });
console.log(e1.message, "|", e2.message, "|", e2.toString(), "|", e3.toString(), e3.cause === e1);
console.log(new SyntaxError("s").name, new ReferenceError("r").name, new EvalError("v").name, new URIError("u").name);
console.log(e3 instanceof TypeError, e3 instanceof Error, e3 instanceof RangeError, e3.constructor === TypeError);
const plain: any = Error("called without new");
console.log(plain.message, plain instanceof Error);
