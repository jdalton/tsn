// Test read-only interface properties: a running ledger uses a getter to satisfy the interface's total property.
interface Ledger {
  readonly total: number;
  add(amount: number): void;
  spend(amount: number): boolean;
}

class RunningLedger implements Ledger {
  private entries: number[];
  private balance: number;
  private owner: string;

  constructor(owner: string) {
    this.owner = owner;
    this.entries = [];
    this.balance = 0;
  }

  get total(): number {
    return this.balance;
  }

  get count(): number {
    return this.entries.length;
  }

  add(amount: number): void {
    if (amount <= 0) return;
    this.entries.push(amount);
    this.balance += amount;
  }

  spend(amount: number): boolean {
    if (amount <= 0 || amount > this.balance) return false;
    this.entries.push(-amount);
    this.balance -= amount;
    return true;
  }

  summary(): string {
    return this.owner + " total=" + this.total + " entries=" + this.count;
  }
}

function drain(ledger: Ledger, chunks: number[]): number {
  let spent = 0;
  for (const c of chunks) {
    if (ledger.spend(c)) spent += c;
  }
  return spent;
}

const ledgers: RunningLedger[] = [new RunningLedger("ops"), new RunningLedger("sales"), new RunningLedger("lab")];
for (let i = 0; i < 12; i++) ledgers[i % ledgers.length].add(50 + i * 35);
let totalSpent = 0;
for (let round = 0; round < 3; round++) {
  for (let i = 0; i < ledgers.length; i++) {
    totalSpent += drain(ledgers[i], [40 + round * 10, 130 + i * 20, 500, 75]);
  }
}
let grand = 0;
for (const l of ledgers) {
  grand += l.total;
  console.log(l.summary());
}
console.log("spent", totalSpent, "remaining", grand, "ledgers", ledgers.length);
