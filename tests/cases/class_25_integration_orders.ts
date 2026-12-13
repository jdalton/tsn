// Test combined features: static numbering, private discount state, getters and subclass overriding for orders.
class BaseOrder {
  static nextId: number = 500;
  readonly id: number;
  readonly amountCents: number;
  protected discountPct: number;
  private noteCount: number;

  constructor(amountCents: number) {
    BaseOrder.nextId += 1;
    this.id = BaseOrder.nextId;
    this.amountCents = amountCents < 0 ? 0 : amountCents;
    this.discountPct = 0;
    this.noteCount = 0;
  }

  protected basePayable(): number {
    return Math.round((this.amountCents * (100 - this.discountPct)) / 100);
  }
  get payable(): number { return this.basePayable(); }
  get notes(): number { return this.noteCount; }
  applyDiscount(pct: number): boolean {
    if (pct < 0 || pct > 50 || pct <= this.discountPct) {
      this.noteCount += 1;
      return false;
    }
    this.discountPct = pct;
    return true;
  }

  describe(): string { return "O" + this.id + " " + this.payable + "c"; }
}

class PriorityOrder extends BaseOrder {
  expediteFeeCents: number;

  constructor(amountCents: number, expediteFeeCents: number) {
    super(amountCents);
    this.expediteFeeCents = expediteFeeCents;
  }

  get payable(): number { return this.basePayable() + this.expediteFeeCents; }
  describe(): string { return "P" + this.id + " " + this.payable + "c"; }
}

class BulkOrder extends BaseOrder {
  units: number;

  constructor(amountCents: number, units: number) {
    super(amountCents);
    this.units = units;
  }
  applyDiscount(pct: number): boolean {
    return super.applyDiscount(this.units >= 10 ? pct + 5 : pct);
  }
}

const orders: BaseOrder[] = [];
for (let i = 0; i < 12; i++) {
  if (i % 3 === 0) orders.push(new PriorityOrder(2000 + i * 310, 250 + i * 10));
  else if (i % 3 === 1) orders.push(new BulkOrder(1500 + i * 240, 4 + i));
  else orders.push(new BaseOrder(900 + i * 180));
}
let applied = 0;
let rejected = 0;
let gross = 0;
let priority = 0;
for (let i = 0; i < orders.length; i++) {
  const o = orders[i];
  const pct = i % 4 === 0 ? 70 : 10 + (i % 5) * 8;
  if (o.applyDiscount(pct)) applied += 1;
  else rejected += 1;
  gross += o.payable;
  if (o instanceof PriorityOrder) priority += 1;
  console.log(o.describe(), "notes", o.notes, "pct", pct);
}
console.log("applied", applied, "rejected", rejected, "gross", gross);
console.log("orders", orders.length, "priority", priority, "nextId", BaseOrder.nextId);
console.log("bad", new BaseOrder(-5).amountCents, new BulkOrder(1000, 20).applyDiscount(50));
