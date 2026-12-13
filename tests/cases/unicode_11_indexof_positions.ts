// Tests indexOf: it returns a code unit position, the start position is also in code units; positions around an emoji differ by 2.
const s = "苹果🍎香蕉🍌苹果🍎葡萄";
console.log(s.length);
console.log(s.indexOf("苹果"), s.indexOf("苹果", 1), s.indexOf("🍎"), s.indexOf("🍎", 3), s.indexOf("🍌"));
console.log(s.indexOf("葡萄"), s.indexOf("西瓜"), s.indexOf(""), s.indexOf("", 5), s.indexOf("", 100));
console.log(s.indexOf("苹果", -5), s.indexOf("苹果", NaN), s.indexOf("苹果", 6.9), s.indexOf("苹果", 7.1));
console.log(s.indexOf("\uD83C"), s.indexOf("\uDF4E"), s.indexOf("\uDF4C"), s.indexOf("\uD83C", 3), s.indexOf("\uD83C", 6));
const positions: number[] = [];
let from = 0;
while (true) {
  const k = s.indexOf("果", from);
  if (k < 0) break;
  positions.push(k);
  from = k + 1;
}
console.log(positions.join(","));
const text = "ça va? ça va très bien, merci. Ça alors!";
let count = 0;
let p = text.indexOf("ça");
while (p >= 0) {
  count++;
  p = text.indexOf("ça", p + 2);
}
console.log(count, text.indexOf("Ça"), text.indexOf("très"), text.indexOf("!"), text.length);
const jp = "すもももももももものうち";
console.log(jp.indexOf("もも"), jp.indexOf("もも", 2), jp.indexOf("の"), jp.indexOf("もものうち"));
console.log(s.slice(s.indexOf("香蕉"), s.indexOf("香蕉") + 4), s.charAt(s.indexOf("🍌") + 2));
