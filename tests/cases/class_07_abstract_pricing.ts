// Test abstract classes and abstract methods: multiple discount rules price a cart subtotal.
abstract class PricingRule {
  code: string;

  constructor(code: string) {
    this.code = code;
  }

  abstract apply(subtotal: number): number;

  describe(subtotal: number): string {
    const payable = this.apply(subtotal);
    return this.code + " " + subtotal + "->" + payable + " off=" + (subtotal - payable);
  }
}

class FlatOff extends PricingRule {
  amount: number;

  constructor(amount: number) {
    super("FLAT");
    this.amount = amount;
  }

  apply(subtotal: number): number {
    return Math.max(0, subtotal - this.amount);
  }
}

class PercentOff extends PricingRule {
  pct: number;
  cap: number;

  constructor(pct: number, cap: number) {
    super("PCT");
    this.pct = pct;
    this.cap = cap;
  }

  apply(subtotal: number): number {
    const off = Math.min(Math.round((subtotal * this.pct) / 100), this.cap);
    return subtotal - off;
  }
}

class ThresholdOff extends PricingRule {
  threshold: number;
  rate: number;

  constructor(threshold: number, rate: number) {
    super("THR");
    this.threshold = threshold;
    this.rate = rate;
  }

  apply(subtotal: number): number {
    if (subtotal < this.threshold) return subtotal;
    const off = Math.round(((subtotal - this.threshold) * this.rate) / 100);
    return subtotal - off;
  }
}

const rules: PricingRule[] = [new FlatOff(250), new PercentOff(12, 400), new ThresholdOff(1000, 20)];
const subtotals: number[] = [190, 480, 1250, 3000, 760, 90];
let collected = 0;
let baseline = 0;
for (let r = 0; r < rules.length; r++) {
  const rule = rules[r];
  let ruleTotal = 0;
  for (let s = 0; s < subtotals.length; s++) {
    const raw = subtotals[s] + r * 5;
    baseline += raw;
    const payable = rule.apply(raw);
    ruleTotal += payable;
    console.log(rule.describe(raw));
  }
  collected += ruleTotal;
  console.log("rule", rule.code, "total", ruleTotal);
}
console.log("baseline", baseline, "collected", collected, "rules", rules.length);
