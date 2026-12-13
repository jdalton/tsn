// Invoice module: default-exports an invoice class, and named-exports a points conversion rate and an invoice-number formatting function.
export const POINTS_PER_YUAN = 3;

export function invoiceNo(seq: number): string {
  const body = seq < 10 ? "0" + seq : "" + seq;
  return "INV-" + body;
}

export default class Invoice {
  id: string;
  subtotalCents: number;
  netCents: number;

  constructor(id: string, subtotalCents: number) {
    this.id = id;
    this.subtotalCents = subtotalCents;
    this.netCents = subtotalCents;
  }

  apply(netCents: number): void {
    this.netCents = netCents;
  }

  points(): number {
    return Math.floor(this.netCents / 100) * POINTS_PER_YUAN;
  }

  summary(): string {
    return (
      this.id +
      " 原价 " +
      this.subtotalCents +
      " 应付 " +
      this.netCents +
      " 积分 " +
      this.points()
    );
  }
}
