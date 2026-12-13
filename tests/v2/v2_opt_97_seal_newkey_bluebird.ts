// opt seal: bluebird's way of adding a key to the built-in Error (w-v2train bench/train/_fail/_min/builtin-add-property)
export {};
// bluebird (js/release/errors.js:99) shares its error classes between copies of the library through a property it defines
// on the built-in `Error`, and it calls Object.defineProperty through its own table of ES5 functions (js/release/es5.js).
// (Object.defineProperty(Error, …) written directly works: the compiler sees it.)
const es5 = { defineProperty: Object.defineProperty, freeze: Object.freeze };
const E: any = Error;
let types = E["__SharedErrorTypes__"];
if (!types) {
  types = es5.freeze({ Timeout: class Timeout extends Error {} });
  es5.defineProperty(E, "__SharedErrorTypes__", { value: types, writable: false, enumerable: false, configurable: false });
}
console.log(typeof E.__SharedErrorTypes__.Timeout, new E.__SharedErrorTypes__.Timeout("t") instanceof Error);
