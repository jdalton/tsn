// A built-in constructor's static method called through Function.prototype.call: the static method read as a function
// value does not use this, so it is just f(a, b); a thisArg with side effects is still evaluated once (WS3, codegen/callee.rs).
console.log(Number.isInteger.call(null, 5), Number.isInteger.call(undefined, 2.5));
let k = 0;
const thisArg = () => {
  k++;
  return null;
};
console.log(Number.isFinite.call(thisArg(), 1 / 0), k);
