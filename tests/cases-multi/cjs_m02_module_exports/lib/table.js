const sep = ",";
module.exports = {
  encode,
  decode: function (s) { return s.split(sep); },
  sep: sep,
};
function encode(xs) { return xs.join(sep); }
