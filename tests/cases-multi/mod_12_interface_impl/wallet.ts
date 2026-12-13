// Wallet payment implementation: charges 1% for small amounts and three per mille for large ones, and checks whether the account balance is sufficient.
import type { PaymentMethod, Settlement } from "./types.ts";

export class WalletPayment implements PaymentMethod {
  readonly code: string;
  balance: number;

  constructor(code: string, balance: number) {
    this.code = code;
    this.balance = balance;
  }

  describe(): string {
    return this.code + " 电子钱包 余额 " + this.balance;
  }

  fee(amountCents: number): number {
    if (amountCents <= 2000) {
      return Math.floor(amountCents / 100);
    }
    return Math.floor((amountCents * 3) / 1000);
  }

  canPay(amountCents: number): boolean {
    if (amountCents <= 0) return false;
    return amountCents + this.fee(amountCents) <= this.balance;
  }

  settle(amountCents: number): Settlement {
    const fee = this.fee(amountCents);
    if (this.canPay(amountCents)) {
      this.balance = this.balance - amountCents - fee;
    }
    return {
      code: this.code,
      gross: amountCents,
      fee,
      net: amountCents - fee,
      note: this.describe(),
    };
  }
}
