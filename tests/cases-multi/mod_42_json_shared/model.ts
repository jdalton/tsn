// The data model and its encoding/decoding: other modules use them through imports.
export interface Item { sku: string; qty: number; price: number }
export interface Order { id: number; customer: string; items: Item[]; paid: boolean; coupon?: string }

export function encodeOrder(o: Order): string {
  return JSON.stringify(o);
}

export function decodeOrder(text: string): Order {
  return JSON.parse(text) as Order;
}

export function orderTotal(o: Order): number {
  let t = 0;
  for (const it of o.items) t += it.qty * it.price;
  return t;
}

export class Ledger {
  entries: Order[] = [];
  label: string;
  constructor(label: string) {
    this.label = label;
  }
  add(o: Order): void {
    this.entries.push(o);
  }
  total(): number {
    let t = 0;
    for (const o of this.entries) t += orderTotal(o);
    return t;
  }
}
