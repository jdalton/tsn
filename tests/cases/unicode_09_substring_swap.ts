// Tests substring: swapped arguments are exchanged, negatives and NaN are treated as 0, overflow is clamped to the end, all in code units.
const s = "数据库🗄️连接池";
console.log(s.length);
console.log(s.substring(0, 3), s.substring(3, 0), s.substring(6), s.substring(6, 100));
console.log(s.substring(-5, 2), s.substring(2, -5), s.substring(NaN, 3), s.substring(3, NaN));
console.log(s.substring(1.9, 3.9), s.substring(100) === "", s.substring(4, 4) === "");
console.log(s.substring(3, 5) === "🗄", s.substring(3, 4).length, s.substring(4, 5).length, s.substring(5, 6).length);
const label = "编号：#A-1024（已归档）";
const from = label.indexOf("#");
const to = label.indexOf("（");
console.log(from, to, label.substring(from + 1, to), label.substring(to + 1, label.length - 1));
let acc = "";
for (let i = 0; i < label.length; i += 2) acc += label.substring(i, i + 1);
console.log(acc, acc.length);
const greek = "αβγδεζηθ";
console.log(greek.substring(2, 5), greek.substring(5, 2), greek.substring(greek.length - 1));
console.log(greek.substring(Infinity, 6), greek.substring(-Infinity, 1), greek.substring(0.5, 1.5));
