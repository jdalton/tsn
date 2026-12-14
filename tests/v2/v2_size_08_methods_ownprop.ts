// An own-property query by a key only known at run time on a built-in value keeps every built-in method
// (src/strip_scan.rs own_query): the answer depends on which methods are installed.
const ks = ["pad", "End", "tri", "mStart"];
const k1: string = ks[0] + ks[1];
const k2: string = ks[2] + ks[3];
const d = Object.getOwnPropertyDescriptor(String.prototype, k1);
console.log(typeof d?.value, d?.enumerable, Object.hasOwn(String.prototype, k2), String.prototype.hasOwnProperty(k1));
console.log(Object.prototype.hasOwnProperty.call(Array.prototype, "fl" + "at"), Array.prototype.propertyIsEnumerable(k1));
