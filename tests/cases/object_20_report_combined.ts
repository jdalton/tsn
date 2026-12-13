// Tests combined object operations: default merging, spread overrides, destructuring, and summarizing a report by region.
interface ReportLine {
  id: number;
  customer: string;
  region: string;
  amount: number;
  paid: boolean;
  coupon?: string;
}
interface LineOverrides {
  region?: string;
  paid?: boolean;
  coupon?: string;
}
interface ReportDefaults {
  region: string;
  paid: boolean;
}
const defaults: ReportDefaults = { region: "east", paid: false };

function makeLine(id: number, customer: string, amount: number, over: LineOverrides): ReportLine {
  const merged = { ...defaults, ...over };
  return {
    id,
    customer,
    region: merged.region,
    amount,
    paid: merged.paid,
    coupon: merged.coupon,
  };
}

const lines: ReportLine[] = [
  makeLine(1, "ann", 120, { paid: true }),
  makeLine(2, "ben", 80, { region: "west", coupon: "SAVE5" }),
  makeLine(3, "cara", 200, { paid: true, region: "west" }),
  makeLine(4, "dan", 50, { coupon: "SAVE5" }),
  makeLine(5, "eve", 300, { paid: true }),
];

const regions: string[] = [];
const totals: number[] = [];
const counts: number[] = [];
let paidCount = 0;
let couponCount = 0;
let collected = 0;
let maxAmount = 0;
let maxCustomer = "";
for (const line of lines) {
  const { id, customer: name, region, amount, paid, coupon } = line;
  let due = amount;
  if (coupon === "SAVE5") due = due - 5;
  if (coupon !== undefined) couponCount++;
  if (paid) {
    paidCount++;
    collected += due;
  }
  if (due > maxAmount) {
    maxAmount = due;
    maxCustomer = name;
  }
  let at = -1;
  for (let i = 0; i < regions.length; i++) {
    if (regions[i] === region) at = i;
  }
  if (at < 0) {
    regions.push(region);
    totals.push(due);
    counts.push(1);
  } else {
    totals[at] += due;
    counts[at] += 1;
  }
  console.log("line " + id + " " + name + " " + region + " due " + due + " paid " + paid + " coupon " + (coupon !== undefined ? coupon : "-"));
}
for (let i = 0; i < regions.length; i++) {
  console.log("region " + regions[i] + " n " + counts[i] + " due " + totals[i]);
}
console.log("lines " + lines.length + " paid " + paidCount + " coupons " + couponCount + " collected " + collected);
console.log("top " + maxCustomer + " " + maxAmount);
