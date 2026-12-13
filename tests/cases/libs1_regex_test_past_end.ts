// A regex test receives undefined from an out-of-bounds read: JS converts it to "undefined" via ToString
const chars = Array.from("ab1");
const ID = /^[a-z0-9]$/;
const U = /^und/;
let i = 0;
let name = "";
do {
  name += chars[i++];
} while (ID.test(chars[i]));
console.log(name, i, ID.test(chars[i]), U.test(chars[i]), U.test(chars[0]));
