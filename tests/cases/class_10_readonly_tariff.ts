// Test readonly fields: read-only parameters and tiered billing for an electricity pricing plan.
class Tariff {
  readonly code: string;
  readonly baseFeeCents: number;
  readonly includedKwh: number;
  readonly rateCents: number;
  readonly nightRateCents: number;

  constructor(code: string, baseFeeCents: number, includedKwh: number, rateCents: number, nightRateCents: number) {
    this.code = code;
    this.baseFeeCents = baseFeeCents;
    this.includedKwh = includedKwh;
    this.rateCents = rateCents;
    this.nightRateCents = nightRateCents;
  }

  monthlyBill(totalKwh: number, nightKwh: number): number {
    const dayKwh = totalKwh - nightKwh;
    const billable = dayKwh > this.includedKwh ? dayKwh - this.includedKwh : 0;
    if (this.includedKwh < 0) return this.baseFeeCents;
    return this.baseFeeCents + billable * this.rateCents + nightKwh * this.nightRateCents;
  }

  label(): string {
    return this.code + "/" + this.baseFeeCents + "/" + this.rateCents;
  }
}

const tariffs: Tariff[] = [
  new Tariff("home", 900, 50, 24, 12),
  new Tariff("home-plus", 1500, 150, 21, 10),
  new Tariff("business", 3200, 400, 18, 8),
];
let bestCode = "";
let bestBill = 0;
let totalBills = 0;
for (let c = 0; c < 6; c++) {
  const totalKwh = 120 + c * 85;
  const nightKwh = Math.floor(totalKwh / 4) + c * 3;
  bestBill = 0;
  for (let t = 0; t < tariffs.length; t++) {
    const bill = tariffs[t].monthlyBill(totalKwh, nightKwh);
    totalBills += bill;
    if (t === 0 || bill < bestBill) {
      bestBill = bill;
      bestCode = tariffs[t].code;
    }
    console.log("customer", c, tariffs[t].label(), bill);
  }
  console.log("customer", c, "kwh", totalKwh, "night", nightKwh, "best", bestCode, bestBill);
}
console.log("tariffs", tariffs.length, "totalBills", totalBills, "lastBest", bestCode, bestBill);
