// Test some: check whether the whole sale batch contains any large order, refund, or unknown region, and verify region by region.
interface Sale { region: string; amount: number; refund: boolean }

const sales: Sale[] = [];
const regions: string[] = ["east", "west", "north"];
for (let i = 0; i < 21; i++) {
  sales.push({ region: regions[i % 3], amount: 120 + ((i * 89) % 850), refund: i % 7 === 0 });
}

const hasBig = sales.some((s) => s.amount > 900);
const hasRefund = sales.some((s) => s.refund);
const hasUnknown = sales.some((s) => s.region !== "east" && s.region !== "west" && s.region !== "north");
const hasTiny = sales.some((s) => s.amount < 50);

const regionFlags: string[] = [];
for (const r of regions) {
  const big = sales.some((s) => s.region === r && s.amount > 900);
  const refund = sales.some((s) => s.region === r && s.refund && s.amount > 500);
  regionFlags.push(r + ":" + big + "/" + refund);
}

let bigCount = 0;
let refundCount = 0;
for (const s of sales) {
  if (s.amount > 800) bigCount++;
  if (s.refund) refundCount++;
}

console.log("sales", sales.length, "big", hasBig, bigCount, "refund", hasRefund, refundCount);
console.log("unknown", hasUnknown, "tiny", hasTiny);
console.log(regionFlags.join(" "));
console.log("agree", hasBig === (bigCount > 0) && hasRefund === (refundCount > 0));
