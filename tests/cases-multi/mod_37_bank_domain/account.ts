// Account module: defines the bank account class, responsible for deposit/withdrawal, frozen state and balance validation, with amounts uniformly stored in cents.
export const MIN_TRANSFER_CENTS = 100;
export const MAX_TRANSFER_CENTS = 500000;

export function formatMoney(cents: number): string {
  const negative = cents < 0;
  const abs = negative ? -cents : cents;
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  const fenText = fen < 10 ? "0" + fen : "" + fen;
  return (negative ? "-" : "") + yuan + "." + fenText;
}

export class Account {
  id: string;
  owner: string;
  balanceCents: number;
  frozen: boolean;

  constructor(id: string, owner: string, openingCents: number) {
    this.id = id;
    this.owner = owner;
    this.balanceCents = openingCents;
    this.frozen = false;
  }

  canWithdraw(cents: number): boolean {
    if (this.frozen) return false;
    return this.balanceCents >= cents;
  }

  deposit(cents: number): boolean {
    if (cents <= 0 || this.frozen) return false;
    this.balanceCents += cents;
    return true;
  }

  withdraw(cents: number): boolean {
    if (!this.canWithdraw(cents)) return false;
    this.balanceCents -= cents;
    return true;
  }

  freeze(): void {
    this.frozen = true;
  }

  describe(): string {
    const state = this.frozen ? "冻结" : "正常";
    return this.id + " " + this.owner + " 余额 " + formatMoney(this.balanceCents) + " " + state;
  }
}
