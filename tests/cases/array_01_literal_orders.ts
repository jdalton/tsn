// Test array literals (numbers, strings, objects) and index reads: aggregate a fixed order detail list.
interface Line { sku: string; qty: number; price: number }

const codes: number[] = [7, 11, 13, 17, 19, 23];
const words: string[] = ["alpha", "beta", "gamma"];
const lines: Line[] = [
  { sku: "A-100", qty: 3, price: 1250 },
  { sku: "B-220", qty: 1, price: 4300 },
  { sku: "C-305", qty: 8, price: 160 },
  { sku: "D-410", qty: 2, price: 2750 },
  { sku: "E-512", qty: 5, price: 890 },
];

let total = 0;
let top = 0;
let topSku = "";
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const amount = line.qty * line.price;
  total += amount;
  if (amount > top) {
    top = amount;
    topSku = line.sku;
  }
}

let codeSum = 0;
for (let i = 0; i < codes.length; i++) {
  codeSum += codes[i];
}
let wordLen = 0;
for (let i = 0; i < words.length; i++) {
  wordLen += words[i].length;
}

const first = lines[0];
const last = lines[lines.length - 1];
const avg = Math.floor(total / lines.length);
console.log("lines", lines.length, "total", total, "top", topSku, top);
console.log("first", first.sku, first.qty, "last", last.sku, last.qty);
console.log("codes", codeSum, "words", wordLen, "avg", avg);
console.log("checks", total > 20000, top > 4000, first.qty < last.qty);
console.log("firstWord", words[0], "lastCode", codes[codes.length - 1]);
