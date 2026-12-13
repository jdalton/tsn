module.exports = fmt;
module.exports.format = format;
module.exports.parse = parse;
function fmt(n) { return module.exports.format(n) + "!"; }
function format(n) { return "<" + n + ">"; }
function parse(s) { return Number(s.slice(1, -1)); }
