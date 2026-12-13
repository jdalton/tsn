console.log("index: start");
const a = require("./a");
console.log("index: after a", a.v);
function getB() {
  return require("./b");
}
console.log("index: before e");
const e = require("./e");
if (a.v > 100) {
  require("./never");
}
console.log("index: end");
module.exports = { a, getB, e };
