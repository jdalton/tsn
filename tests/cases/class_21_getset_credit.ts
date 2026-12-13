// Test getter/setter: credit limit validation, available credit and daily interest for a credit account.
class CreditAccount {
  readonly id: string;
  private limitCents: number;
  private usedCents: number;
  private rateBps: number;
  private changes: number;

  constructor(id: string, limitCents: number, rateBps: number) {
    this.id = id;
    this.limitCents = limitCents > 0 ? limitCents : 0;
    this.usedCents = 0;
    this.rateBps = rateBps;
    this.changes = 0;
  }

  get limit(): number { return this.limitCents; }

  set limit(v: number) {
    this.limitCents = v < 0 ? 0 : Math.round(v);
    if (this.usedCents > this.limitCents) this.usedCents = this.limitCents;
    this.changes += 1;
  }

  get used(): number { return this.usedCents; }
  get available(): number { return this.limitCents - this.usedCents; }
  get ratePct(): number { return this.rateBps / 100; }

  charge(amount: number): boolean {
    if (amount <= 0 || amount > this.available) return false;
    this.usedCents += amount;
    return true;
  }

  repay(amount: number): number {
    if (amount <= 0) return 0;
    const paid = amount < this.usedCents ? amount : this.usedCents;
    this.usedCents -= paid;
    return paid;
  }

  interestCents(days: number): number {
    return Math.round((this.usedCents * this.rateBps * days) / 3650000);
  }

  summary(): string {
    return this.id + " limit=" + this.limitCents + " used=" + this.usedCents + " avail=" + this.available + " chg=" + this.changes;
  }
}

const cards: CreditAccount[] = [new CreditAccount("c1", 50000, 1800), new CreditAccount("c2", 120000, 950)];
let charged = 0;
let repaid = 0;
let interest = 0;
for (let i = 0; i < 30; i++) {
  const card = cards[i % cards.length];
  if (i % 5 === 0) card.limit = card.limit * 2;
  else if (i % 3 === 0) repaid += card.repay(300 + i * 40);
  else if (card.charge(700 + i * 55)) charged += 700 + i * 55;
}
for (const card of cards) {
  interest += card.interestCents(30);
  console.log(card.summary());
}
console.log("charged", charged, "repaid", repaid, "interest", interest, "rate", cards[0].ratePct);
console.log("overLimit", new CreditAccount("x", -10, 1200).limit, new CreditAccount("y", 1000, 1200).available);
