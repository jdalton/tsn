// Inventory domain module: defines three structures — product, inventory ledger and report row — plus a constant object for restock status.
export interface Product {
  sku: string;
  name: string;
  category: string;
  unitCost: number;
}

export interface StockLine {
  sku: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
}

export interface InventoryRow {
  sku: string;
  name: string;
  category: string;
  available: number;
  value: number;
  status: string;
}

export const StockStatus = {
  Ok: "充足",
  Low: "偏低",
  Out: "缺货",
} as const;

export type StockStatus = (typeof StockStatus)[keyof typeof StockStatus];
