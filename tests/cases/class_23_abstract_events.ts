// Test abstract class and instanceof dispatch: billing events compute amounts by subtype and aggregate them.
abstract class BillingEvent {
  readonly account: string;
  readonly sequence: number;

  constructor(account: string, sequence: number) {
    this.account = account;
    this.sequence = sequence;
  }
  abstract amountCents(): number;
  describe(): string {
    return this.account + "#" + this.sequence + "=" + this.amountCents();
  }
}

class UsageEvent extends BillingEvent {
  units: number;
  unitCents: number;

  constructor(account: string, sequence: number, units: number, unitCents: number) {
    super(account, sequence);
    this.units = units;
    this.unitCents = unitCents;
  }
  amountCents(): number {
    return this.units * this.unitCents;
  }
}

class FixedEvent extends BillingEvent {
  feeCents: number;

  constructor(account: string, sequence: number, feeCents: number) {
    super(account, sequence);
    this.feeCents = feeCents;
  }
  amountCents(): number {
    return this.feeCents;
  }
}

class RefundEvent extends BillingEvent {
  creditCents: number;

  constructor(account: string, sequence: number, creditCents: number) {
    super(account, sequence);
    this.creditCents = creditCents;
  }
  amountCents(): number {
    return -this.creditCents;
  }
}

const events: BillingEvent[] = [];
for (let i = 0; i < 21; i++) {
  const account = "acct" + (i % 4);
  if (i % 3 === 0) events.push(new UsageEvent(account, i, 5 + (i % 9), 12 + (i % 5)));
  else if (i % 3 === 1) events.push(new FixedEvent(account, i, 250 + i * 9));
  else events.push(new RefundEvent(account, i, 40 + i * 3));
}
let usage = 0;
let fixed = 0;
let refund = 0;
let net = 0;
const perAccount: number[] = [0, 0, 0, 0];
for (const ev of events) {
  net += ev.amountCents();
  if (ev instanceof UsageEvent) usage += ev.amountCents();
  else if (ev instanceof RefundEvent) refund += ev.amountCents();
  else if (ev instanceof FixedEvent) fixed += ev.amountCents();
  const idx = ev.sequence % 4;
  perAccount[idx] += ev.amountCents();
  if (ev.sequence % 5 === 0) console.log(ev.describe());
}
console.log("usage", usage, "fixed", fixed, "refund", refund, "net", net);
console.log("acct0", perAccount[0], "acct1", perAccount[1], "acct2", perAccount[2], "acct3", perAccount[3]);
console.log("events", events.length, "abstract", events[0] instanceof BillingEvent);
