'use strict';
/** the whole export is a function expression */
module.exports = function (val) {
  return typeof val === "number" ? val * 2 : String(val).length;
};
