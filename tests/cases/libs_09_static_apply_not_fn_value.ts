// tsn-config: strict-false
// fflate's strFromU8: `r += String.fromCharCode.apply(null, dat.subarray(i, i + 16384))`.
// The String.fromCharCode in `built-in class.static method.apply(...)` is just a name, not a function value in the program -
// It must not take the "f.apply(thisArg, argument array): f is a function value" path (that would evaluate String.fromCharCode's value: using the class itself as a value).
function strFromU8(dat: Uint8Array): string {
  let r = '';
  for (let i = 0; i < dat.length; i += 4)
    r += String.fromCharCode.apply(null, dat.subarray(i, i + 4));
  return r;
}
const bytes = new Uint8Array([104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100]);
console.log(strFromU8(bytes));
const codes = [0x1f600, 0x41];
console.log(String.fromCodePoint.apply(null, codes) + "!", String.fromCharCode.apply(String, [72, 105]));
