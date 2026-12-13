// Test private fields and private methods: wallet freeze/charge can only go through public operations.
class Wallet {
  readonly owner: string;
  private balance: number;
  private held: number;
  private failures: number;

  constructor(owner: string, opening: number) {
    this.owner = owner;
    this.balance = opening < 0 ? 0 : opening;
    this.held = 0;
    this.failures = 0;
  }

  private reject(): boolean {
    this.failures += 1;
    return false;
  }

  topUp(amount: number): void {
    if (amount <= 0) {
      this.failures += 1;
      return;
    }
    this.balance += amount;
  }

  hold(amount: number): boolean {
    if (amount <= 0 || amount > this.balance) return this.reject();
    this.balance -= amount;
    this.held += amount;
    return true;
  }

  release(amount: number): boolean {
    if (amount <= 0 || amount > this.held) return this.reject();
    this.held -= amount;
    this.balance += amount;
    return true;
  }

  capture(amount: number): boolean {
    if (amount <= 0 || amount > this.held) return this.reject();
    this.held -= amount;
    return true;
  }

  available(): number { return this.balance; }
  frozen(): number { return this.held; }

  report(): string {
    return this.owner + " avail=" + this.balance + " held=" + this.held + " fail=" + this.failures;
  }
}

const wallets: Wallet[] = [new Wallet("a", 400), new Wallet("b", 1000), new Wallet("c", 50)];
let held = 0;
let captured = 0;
let released = 0;
for (let i = 0; i < 45; i++) {
  const w = wallets[i % wallets.length];
  const amount = 5 + ((i * 17) % 220);
  const op = Math.floor(i / wallets.length) % 3;
  if (op === 0 && w.hold(amount)) held += amount;
  else if (op === 1 && w.capture(amount)) captured += amount;
  else if (op === 2 && w.release(amount)) released += amount;
}
for (const w of wallets) console.log(w.report());
console.log("held", held, "captured", captured, "released", released);
