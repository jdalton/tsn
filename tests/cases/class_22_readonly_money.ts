// Test readonly value objects: amount operations return a new instance and never modify an existing one.
class Money {
  readonly cents: number;
  readonly currency: string;

  constructor(cents: number, currency: string) {
    this.cents = Math.round(cents);
    this.currency = currency;
  }

  plus(other: Money): Money {
    if (other.currency !== this.currency) return new Money(this.cents, this.currency);
    return new Money(this.cents + other.cents, this.currency);
  }

  times(factor: number): Money {
    return new Money(this.cents * factor, this.currency);
  }

  split(parts: number): number[] {
    const out: number[] = [];
    if (parts <= 0) return out;
    const base = Math.floor(this.cents / parts);
    let rest = this.cents - base * parts;
    for (let i = 0; i < parts; i++) {
      const extra = rest > 0 ? 1 : 0;
      rest -= extra;
      out.push(base + extra);
    }
    return out;
  }

  label(): string {
    return this.currency + " " + (this.cents / 100).toFixed(2);
  }
}

const invoices: number[] = [];
for (let i = 0; i < 10; i++) invoices.push(1099 + i * 733);
let grand = new Money(0, "CNY");
let discounted = 0;
for (let i = 0; i < invoices.length; i++) {
  const raw = new Money(invoices[i], "CNY");
  const net = i % 3 === 0 ? raw.times(0.9) : raw;
  const tax = net.times(0.13);
  const due = net.plus(tax);
  grand = grand.plus(due);
  const shares = due.split(3);
  if (shares.length === 3) discounted += shares[0];
  console.log(raw.label(), net.label(), due.label(), shares.length);
}
const untouched = new Money(500, "CNY");
const bigger = untouched.times(4);
console.log("grand", grand.label(), "untouched", untouched.label(), "bigger", bigger.label());
console.log("split", untouched.split(4).length, "discounted", discounted, "invoices", invoices.length);
