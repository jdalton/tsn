// Order type module: defines the shared structures for order items, checkout detail rows and the order checkout result.
export interface OrderItem {
  productId: string;
  qty: number;
}

export interface SettledLine {
  name: string;
  qty: number;
  unitCents: number;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  note: string;
}

export interface OrderResult {
  orderId: string;
  lines: SettledLine[];
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  missing: number;
  planNote: string;
}
