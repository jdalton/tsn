// Test private methods and private fields: an order state machine only exposes controlled transition operations.
class Order {
  readonly id: string;
  readonly totalCents: number;
  private status: string;
  private steps: number;
  private rejected: number;

  constructor(id: string, totalCents: number) {
    this.id = id;
    this.totalCents = totalCents < 0 ? 0 : totalCents;
    this.status = "new";
    this.steps = 0;
    this.rejected = 0;
  }

  private move(next: string): boolean {
    if (this.status === "new" && next === "paid") {
      this.status = next;
      this.steps += 1;
      return true;
    }
    if (this.status === "paid" && next === "shipped") {
      this.status = next;
      this.steps += 1;
      return true;
    }
    if (next === "cancelled" && (this.status === "new" || this.status === "paid")) {
      this.status = next;
      this.steps += 1;
      return true;
    }
    this.rejected += 1;
    return false;
  }

  pay(): boolean { return this.move("paid"); }
  ship(): boolean { return this.move("shipped"); }
  cancel(): boolean { return this.move("cancelled"); }

  get state(): string { return this.status; }

  audit(): string {
    return this.id + " " + this.status + " " + this.totalCents + "c steps=" + this.steps + " rej=" + this.rejected;
  }
}

const orders: Order[] = [];
for (let i = 0; i < 9; i++) orders.push(new Order("o" + (100 + i), 900 + i * 175));
let paid = 0;
let shipped = 0;
let cancelled = 0;
let badTransitions = 0;
for (let round = 0; round < 5; round++) {
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    const action = (round + i) % 4;
    let ok = false;
    if (action === 0) {
      ok = o.pay();
      if (ok) paid += 1;
    } else if (action === 1) {
      ok = o.ship();
      if (ok) shipped += 1;
    } else if (action === 2) {
      ok = o.cancel();
      if (ok) cancelled += 1;
    } else {
      ok = o.ship();
    }
    if (!ok) badTransitions += 1;
  }
}
let revenue = 0;
for (const o of orders) {
  if (o.state === "paid" || o.state === "shipped") revenue += o.totalCents;
  console.log(o.audit());
}
console.log("paid", paid, "shipped", shipped, "cancelled", cancelled);
console.log("bad", badTransitions, "revenue", revenue, "orders", orders.length);
