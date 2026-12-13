// Product inventory module: stores mock products and sellable quantities, and provides query, reservation and replenishment for the order service to call.
export interface StockItem {
  sku: string;
  name: string;
  price: number;
  onHand: number;
}

const shelf: StockItem[] = [
  { sku: "A-1", name: "机械键盘", price: 300, onHand: 5 },
  { sku: "B-2", name: "无线鼠标", price: 120, onHand: 2 },
  { sku: "C-3", name: "桌面支架", price: 80, onHand: 0 },
  { sku: "D-4", name: "扩展坞", price: 450, onHand: 6 },
];

export function findItem(sku: string): StockItem | undefined {
  for (const item of shelf) {
    if (item.sku === sku) return item;
  }
  return undefined;
}

export function availableOf(sku: string): number {
  const item = findItem(sku);
  if (item === undefined) return 0;
  return item.onHand;
}

export function takeStock(sku: string, qty: number): boolean {
  const item = findItem(sku);
  if (item === undefined) return false;
  if (qty <= 0 || qty > item.onHand) return false;
  item.onHand -= qty;
  return true;
}

export function restoreStock(sku: string, qty: number): void {
  const item = findItem(sku);
  if (item !== undefined && qty > 0) {
    item.onHand += qty;
  }
}
