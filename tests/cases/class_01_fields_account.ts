// Test class fields, constructors, instance methods and this: an account deposit/withdrawal ledger.
class Account {
  owner: string;
  balance: number;
  txCount: number;
  lastDelta: number;

  constructor(owner: string, opening: number) {
    this.owner = owner;
    this.balance = opening;
    this.txCount = 0;
    this.lastDelta = 0;
  }

  deposit(amount: number): number {
    if (amount <= 0) {
      return this.balance;
    }
    this.balance = this.balance + amount;
    this.txCount = this.txCount + 1;
    this.lastDelta = amount;
    return this.balance;
  }

  withdraw(amount: number): boolean {
    if (amount <= 0 || amount > this.balance) {
      return false;
    }
    this.balance = this.balance - amount;
    this.txCount = this.txCount + 1;
    this.lastDelta = -amount;
    return true;
  }

  transferTo(other: Account, amount: number): boolean {
    if (!this.withdraw(amount)) {
      return false;
    }
    other.deposit(amount);
    return true;
  }

  report(): string {
    return this.owner + " balance=" + this.balance + " tx=" + this.txCount + " last=" + this.lastDelta;
  }
}

const ledger: Account[] = [new Account("alice", 500), new Account("bob", 250), new Account("carol", 0)];
let moved = 0;
for (let i = 0; i < 40; i++) {
  const from = ledger[i % ledger.length];
  const to = ledger[(i + 1) % ledger.length];
  const amount = 7 + ((i * 13) % 61);
  if (from.transferTo(to, amount)) {
    moved += amount;
  }
}
let totalBalance = 0;
for (const acc of ledger) {
  totalBalance += acc.balance;
  console.log(acc.report());
}
console.log("moved", moved, "total", totalBalance, "balanced", totalBalance === 750);
