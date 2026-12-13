// Payment interface module: declares only the payment-method interface and settlement structure, shared by the two implementation modules.
export interface Settlement {
  readonly code: string;
  readonly gross: number;
  readonly fee: number;
  readonly net: number;
  readonly note: string;
}

export interface PaymentMethod {
  readonly code: string;
  describe(): string;
  fee(amountCents: number): number;
  canPay(amountCents: number): boolean;
  settle(amountCents: number): Settlement;
}
