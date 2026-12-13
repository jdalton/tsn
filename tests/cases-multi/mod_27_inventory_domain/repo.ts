// In-memory repository module: stores the product catalog and inventory ledger, and provides primitives for query, reservation, replenishment and full reads.
import type { Product, StockLine } from "./domain.ts";

const products: Product[] = [
  { sku: "KB-01", name: "机械键盘", category: "外设", unitCost: 260 },
  { sku: "MS-02", name: "无线鼠标", category: "外设", unitCost: 90 },
  { sku: "MN-03", name: "27寸显示器", category: "显示", unitCost: 1100 },
  { sku: "CB-04", name: "编织线缆", category: "配件", unitCost: 25 },
  { sku: "HP-05", name: "头戴耳机", category: "音频", unitCost: 320 },
  { sku: "ST-06", name: "桌面支架", category: "配件", unitCost: 140 },
  { sku: "HD-07", name: "移动硬盘", category: "存储", unitCost: 480 },
  { sku: "DK-08", name: "扩展坞", category: "配件", unitCost: 210 },
];

const lines: StockLine[] = [
  { sku: "KB-01", onHand: 12, reserved: 3, reorderPoint: 5 },
  { sku: "MS-02", onHand: 20, reserved: 2, reorderPoint: 8 },
  { sku: "MN-03", onHand: 4, reserved: 2, reorderPoint: 3 },
  { sku: "CB-04", onHand: 50, reserved: 0, reorderPoint: 10 },
  { sku: "HP-05", onHand: 6, reserved: 0, reorderPoint: 4 },
  { sku: "ST-06", onHand: 9, reserved: 5, reorderPoint: 5 },
  { sku: "HD-07", onHand: 2, reserved: 0, reorderPoint: 3 },
  { sku: "DK-08", onHand: 0, reserved: 0, reorderPoint: 2 },
];

export function allProducts(): Product[] {
  return products;
}

export function allLines(): StockLine[] {
  return lines;
}

export function findProduct(sku: string): Product | undefined {
  for (const product of products) {
    if (product.sku === sku) return product;
  }
  return undefined;
}

export function findLine(sku: string): StockLine | undefined {
  for (const line of lines) {
    if (line.sku === sku) return line;
  }
  return undefined;
}

export function reserveStock(sku: string, qty: number): boolean {
  const line = findLine(sku);
  if (line === undefined) return false;
  const free = line.onHand - line.reserved;
  if (qty <= 0 || qty > free) return false;
  line.reserved += qty;
  return true;
}

export function releaseStock(sku: string, qty: number): boolean {
  const line = findLine(sku);
  if (line === undefined) return false;
  if (qty <= 0 || qty > line.reserved) return false;
  line.reserved -= qty;
  return true;
}

export function receiveStock(sku: string, qty: number): boolean {
  const line = findLine(sku);
  if (line === undefined || qty <= 0) return false;
  line.onHand += qty;
  return true;
}
