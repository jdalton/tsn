// Inventory service module: combines repository data to compute available quantity, value and restock status, generates the report in descending value order and handles outgoing stock.
import type { InventoryRow } from "./domain.ts";
import { StockStatus } from "./domain.ts";
import {
  allLines,
  allProducts,
  findLine,
  findProduct,
  reserveStock,
} from "./repo.ts";

export interface InventoryReport {
  rows: InventoryRow[];
  totalValue: number;
  lowCount: number;
  outCount: number;
  reservedTotal: number;
}

function statusFor(available: number, reorderPoint: number): string {
  if (available <= 0) return StockStatus.Out;
  if (available <= reorderPoint) return StockStatus.Low;
  return StockStatus.Ok;
}

export function buildReport(): InventoryReport {
  const rows: InventoryRow[] = [];
  let totalValue = 0;
  let lowCount = 0;
  let outCount = 0;
  let reservedTotal = 0;

  for (const product of allProducts()) {
    const line = findLine(product.sku);
    if (line === undefined) continue;
    const available = line.onHand - line.reserved;
    const value = available * product.unitCost;
    const status = statusFor(available, line.reorderPoint);
    totalValue += value;
    reservedTotal += line.reserved;
    if (status === StockStatus.Out) outCount += 1;
    else if (status === StockStatus.Low) lowCount += 1;
    rows.push({
      sku: product.sku,
      name: product.name,
      category: product.category,
      available: available,
      value: value,
      status: status,
    });
  }

  for (let i = 1; i < rows.length; i++) {
    const current = rows[i];
    let j = i - 1;
    while (j >= 0 && rows[j].value < current.value) {
      rows[j + 1] = rows[j];
      j -= 1;
    }
    rows[j + 1] = current;
  }

  return {
    rows: rows,
    totalValue: totalValue,
    lowCount: lowCount,
    outCount: outCount,
    reservedTotal: reservedTotal,
  };
}

export function shipOrder(sku: string, qty: number): string {
  const product = findProduct(sku);
  const line = findLine(sku);
  if (product === undefined || line === undefined) {
    return "未知商品 " + sku;
  }
  const free = line.onHand - line.reserved;
  if (!reserveStock(sku, qty)) {
    return "出库失败 " + sku + " 需要 " + qty + " 可用 " + free;
  }
  return "出库 " + sku + " " + product.name + " x" + qty;
}

export function lineCount(): number {
  return allLines().length;
}
