"use strict";
const compiled = require("./compiled");
const fn = require("./fn.js");
module.exports = function () { return compiled.default(10) + fn(1) + (compiled.__esModule ? 100 : 0); };
