// Tests substr: the start can be negative, the second argument is a length, and it counts in code units.
const s = "téléphone📱portable";
console.log(s.length);
console.log(s.substr(0, 9), s.substr(9, 2), s.substr(11), s.substr(-8));
console.log(s.substr(-8, 4), s.substr(2, 0) === "", s.substr(2, -3) === "", s.substr(100) === "");
console.log(s.substr(NaN, 2), s.substr(1.7, 2.9), s.substr(-100, 3), s.substr(3, NaN) === "");
console.log(s.substr(9, 1).length, s.substr(10, 1).length, s.substr(9, 1) + s.substr(10, 1) === "📱");
const zh = "零一二三四五六七八九";
for (let i = 0; i < zh.length; i += 3) console.log(i, zh.substr(i, 3), zh.substr(-i - 1, 2));
console.log(zh.substr(7, 100), zh.substr(-2, 100), zh.substr(0, Infinity) === zh);
