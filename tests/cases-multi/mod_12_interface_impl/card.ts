// Bank card payment implementation: fee is six per mille, capped at 500 cents per transaction, and subject to a per-transaction limit.
import type { PaymentMethod, Settlement } from "./types.ts";

export class CardPayment implements PaymentMethod {
  readonly code: string;
  brand: string;
  singleLimit: number;

  constructor(code: string, brand: string, singleLimit: number) {
    this.code = code;
    this.brand = brand;
    this.singleLimit = singleLimit;
  }

  describe(): string {
    return this.code + " 银行卡 " + this.brand;
  }

  fee(amountCents: number): number {
    const raw = Math.floor((amountCents * 6) / 1000);
    return raw > 500 ? 500 : raw;
  }

  canPay(amountCents: number): boolean {
    return amountCents > 0 && amountCents <= this.singleLimit;
  }

  settle(amountCents: number): Settlement {
    const fee = this.fee(amountCents);
    return {
      code: this.code,
      gross: amountCents,
      fee,
      net: amountCents - fee,
      note: this.describe(),
    };
  }
}
