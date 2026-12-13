// Test super(...) in a subclass constructor: subscription plan conversion and price validation.
class Subscription {
  planName: string;
  months: number;
  monthlyCents: number;
  active: boolean;

  constructor(planName: string, months: number, monthlyCents: number) {
    this.planName = planName;
    this.months = months < 1 ? 1 : months;
    this.monthlyCents = monthlyCents < 0 ? 0 : monthlyCents;
    this.active = true;
  }

  totalCents(): number {
    return this.months * this.monthlyCents;
  }

  describe(): string {
    return this.planName + " months=" + this.months + " cents=" + this.totalCents();
  }
}

class TrialSubscription extends Subscription {
  converted: boolean;

  constructor(days: number, monthlyCents: number) {
    super("trial", Math.max(1, Math.ceil(days / 30)), Math.floor(monthlyCents / 2));
    this.converted = false;
  }

  convert(): void {
    if (this.converted) return;
    this.converted = true;
    this.planName = "standard";
    this.monthlyCents = this.monthlyCents * 2;
  }
}

class AnnualSubscription extends Subscription {
  discountPct: number;

  constructor(monthlyCents: number, discountPct: number) {
    super("annual", 12, monthlyCents);
    this.discountPct = discountPct < 0 ? 0 : discountPct;
  }

  totalCents(): number {
    return Math.round((this.months * this.monthlyCents * (100 - this.discountPct)) / 100);
  }
}

const plans: Subscription[] = [];
let revenue = 0;
let converted = 0;
for (let i = 0; i < 10; i++) {
  if (i % 2 === 0) {
    const trial = new TrialSubscription(10 + i * 7, 900 + i * 30);
    if (i % 4 === 0) trial.convert();
    plans.push(trial);
  } else {
    plans.push(new AnnualSubscription(1200 + i * 45, (i * 5) % 30));
  }
}
for (const plan of plans) {
  revenue += plan.totalCents();
  if (plan instanceof TrialSubscription && plan.converted) converted += 1;
  console.log(plan.describe());
}
console.log("revenue", revenue, "converted", converted, "count", plans.length);
