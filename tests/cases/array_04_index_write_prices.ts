// Test index read/write: adjust prices in place and swap first and last, comparing totals before and after.
const prices: number[] = [];
for (let i = 0; i < 16; i++) {
  prices.push(80 + ((i * 31) % 90));
}

let before = 0;
let highBefore = 0;
for (let i = 0; i < prices.length; i++) {
  before += prices[i];
  if (prices[i] > 140) highBefore++;
}

for (let i = 0; i < prices.length; i++) {
  if (prices[i] < 100) {
    prices[i] = prices[i] + 15;
  } else if (prices[i] > 150) {
    prices[i] = prices[i] - 10;
  }
}

const n = prices.length;
for (let i = 0; i < Math.floor(n / 2); i += 2) {
  const tmp = prices[i];
  prices[i] = prices[n - 1 - i];
  prices[n - 1 - i] = tmp;
}

let after = 0;
let highAfter = 0;
for (let i = 0; i < n; i++) {
  after += prices[i];
  if (prices[i] > 140) highAfter++;
}

const mid = Math.floor(n / 2);
console.log("before", before, "after", after, "delta", after - before);
console.log("high", highBefore, highAfter, "first", prices[0], "last", prices[n - 1]);
console.log("mid", prices[mid], "min", prices[mid - 3], "max", prices[mid + 3]);
console.log("parity", n % 2, "larger", after > before);
