// Tests two barrels each using export *: main imports different symbols from the numeric barrel and the text barrel and aggregates them.
import { clamp, describeMathBarrel, digitSum, gcd, isPrime } from "./barrel_math.ts";
import { countVowels, describeTextBarrel, initialism, reverseText, truncate } from "./barrel_text.ts";

console.log("main 开始，按 import 顺序应先 math 后 text");
console.log("数值 barrel", describeMathBarrel());
console.log("文本 barrel", describeTextBarrel());

const values: number[] = [120, -33, 47, -8, 0, 96];
let clampedTotal = 0;

for (const value of values) {
  const clamped = clamp(value, -50, 50);
  clampedTotal += clamped;
  console.log("夹取", value, "->", clamped);
}

const pairs: number[][] = [
  [36, 60],
  [17, 5],
  [270, 192],
  [13, 0],
];

for (const item of pairs) {
  console.log("gcd", item[0], item[1], "=", gcd(item[0], item[1]));
}

const primes: number[] = [];
for (let n = 2; n <= 60; n++) {
  if (isPrime(n)) primes.push(n);
}
console.log("素数", primes.join(","), "个数", primes.length);

let digits = 0;
for (const value of values) {
  digits += digitSum(value);
}
console.log("数位和", digits, "夹取和", clampedTotal);

const phrases: string[] = ["quick brown fox", "modular type system", "export star barrel"];
let vowels = 0;

for (const phrase of phrases) {
  vowels += countVowels(phrase);
  console.log("原文", phrase);
  console.log("  截断", truncate(phrase, 12), "反转", reverseText(phrase));
  console.log("  缩写", initialism(phrase), "元音", countVowels(phrase));
}

console.log("元音数", vowels, "短语数", phrases.length);
console.log("总计", clampedTotal + digits + vowels);
