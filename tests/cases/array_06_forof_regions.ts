// Test for-of over an order array: accumulate amounts and counts by region, and build a summary string per region.
interface Order { region: string; amount: number }

const regions: string[] = ["east", "west", "north"];
const orders: Order[] = [];
for (let i = 0; i < 24; i++) {
  orders.push({ region: regions[i % 3], amount: 50 + ((i * 73) % 400) });
}

let total = 0;
let east = 0;
let west = 0;
let north = 0;
for (const o of orders) {
  total += o.amount;
  if (o.region === "east") east += o.amount;
  else if (o.region === "west") west += o.amount;
  else north += o.amount;
}

const parts: string[] = [];
let bestRegion = regions[0];
let bestSum = 0;
for (const r of regions) {
  let sum = 0;
  let count = 0;
  for (const o of orders) {
    if (o.region === r) {
      sum += o.amount;
      count++;
    }
  }
  parts.push(r + ":" + count + "/" + sum);
  if (sum > bestSum) {
    bestSum = sum;
    bestRegion = r;
  }
}

const regionSum = east + west + north;
console.log("orders", orders.length, "total", total, "regionSum", regionSum);
console.log("east", east, "west", west, "north", north);
console.log("best", bestRegion, bestSum, "consistent", regionSum === total);
console.log(parts.join(" "));
