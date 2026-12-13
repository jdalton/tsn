export {};
// trimLeft / trimRight (Annex B aliases) and the Function global as a value
console.log(JSON.stringify(" \t x \n".trimLeft()), JSON.stringify(" \t x \n".trimRight()));
console.log(String.prototype.trimLeft === String.prototype.trimStart, String.prototype.trimRight === String.prototype.trimEnd);
console.log(String.prototype.trimLeft.name, String.prototype.trimRight.name);
console.log(typeof Function, Function.name, Function.prototype.constructor === Function);
console.log(Object.getPrototypeOf(() => 1) === Function.prototype, (function () {}) instanceof Function, ({}) instanceof Function);
console.log(Object.getPrototypeOf(Function.prototype) === Object.prototype, typeof Function.prototype.call);
class K {}
console.log(K instanceof Function, Object.getPrototypeOf(K) === Function.prototype);
// a probe for code generation from strings: the program's result does not depend on the path taken
function canEval(): boolean {
  try { return (new Function("return 1") as () => number)() === 1; } catch { return false; }
}
function viaCall(): boolean {
  try { return typeof Function("a", "return a") === "function"; } catch (e) { return e instanceof Error; }
}
console.log(canEval() === canEval(), viaCall(), "done");
