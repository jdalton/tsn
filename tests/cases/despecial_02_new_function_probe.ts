// typebox's Environment.CanEvaluate shape: probe whether code generation from strings works, take another path when it throws.
function Evaluate(...args: string[]): globalThis.Function {
  return new (globalThis.Function)(...args);
}
function tryEvaluate(): boolean {
  try {
    Evaluate("null")();
    return true;
  } catch {
    return false;
  }
}
function tryPlain(): boolean {
  try {
    const f = new Function("a", "b", "return a + b");
    return typeof f === "function";
  } catch (e) {
    return false;
  }
}
const a = tryEvaluate(), b = tryPlain();
// the program's observable result does not depend on which path was taken
console.log(a === b, "done");
// the arguments are evaluated, in order, before the function is (or is not) built
function s(x: string): string {
  console.log("arg", x);
  return x;
}
try {
  new Function(s("a"), s("return a"));
} catch {}
try {
  Function(s("b"));
} catch {}
console.log("end");
