export {};
// Round 5 (w173): String.prototype methods on proven strings have known result kinds (predict.rs string_method), and
// charCodeAt is read inline (IPred::StrCharCode) while String.prototype.charCodeAt is intact.
const base = ["ab", "c", "déf"].join("-") + "\n";
const text = base.repeat(3);
let sum = 0;
for (let i = -2; i < text.length + 2; i++) {
  const c = text.charCodeAt(i);
  if (c === c) sum += c; else sum += 1000;
}
console.log(sum, text.charCodeAt(1.7), text.charCodeAt(NaN), text.charCodeAt(-0.5), text.charCodeAt(Infinity));
let rope = "";
for (let i = 0; i < 50; i++) rope += String.fromCharCode(65 + (i % 26));
console.log(rope.charCodeAt(30), rope.indexOf("Z"), rope.slice(2, 5), rope.split("A").length, rope.at(-1), rope.includes("XYZ"));
const n = 5 + "";
console.log(typeof n, n.padStart(3, "0"), ("x" + 1).toUpperCase());
