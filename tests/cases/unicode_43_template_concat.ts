// Tests concatenation and template literals: mixing various scripts with numbers and booleans, accumulating with +=, lengths in code units.
const name = "José";
const city = "東京";
const n = 3;
const ok = true;
const msg = `${name} 在 ${city} 买了 ${n} 个🍙（${ok}）`;
console.log(msg, msg.length);
let acc = "";
for (let i = 1; i <= 5; i++) acc += i + "号" + (i % 2 === 0 ? "✔" : "✘") + " ";
console.log(acc, acc.length);
const price = 12.5;
console.log("合计：" + price * n + "元", "π≈" + 3.14159, 1 + "中" + 2, "中" + 1 + 2, 1 + 2 + "中", "温度" + -4.5 + "℃");
let s = "";
s += "α";
s += 1;
s += "β";
s += true;
s += "😀";
s += null;
s += "γ";
console.log(s, s.length);
const partsA: string[] = ["春", "夏", "秋", "冬"];
let seasons = "";
for (const p of partsA) seasons = seasons + p + (seasons.length < 6 ? "→" : "");
console.log(seasons, seasons.length);
const long = `${msg}｜${msg}｜${acc}`;
console.log(long.length, long.indexOf("｜"), long.lastIndexOf("｜"), long.split("｜").length);
const nested = `外${`中${`内${"😀"}内`}中`}外`;
console.log(nested, nested.length, nested.indexOf("😀"));
console.log("a".concat("中", "😀", "é"), "".concat("\ud83d", "\ude00") === "😀", "x".concat().length, "数".concat("1", "2").length);
let big = "";
for (let i = 0; i < 300; i++) big += i % 3 === 0 ? "中" : i % 3 === 1 ? "é" : "😀";
console.log(big.length, big.charAt(299), big.slice(0, 5), big.indexOf("😀😀"), big.lastIndexOf("中"));
const multi = `第一行：你好
第二行：😀
第三行：fin`;
console.log(multi.split("\n").length, multi.length, multi.indexOf("\n"), multi.lastIndexOf("\n"));
