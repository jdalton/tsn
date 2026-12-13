// Spare inventory core module: internally handles account setup, in/out movements, reservations and stocktaking, and exports a trimmed API under aliases at the end.
export interface StockRecord {
  sku: string;
  onHand: number;
  reserved: number;
}

function openStock(sku: string, onHand: number): StockRecord {
  return { sku, onHand, reserved: 0 };
}

function recordMovement(record: StockRecord, delta: number, reason: string): string {
  record.onHand += delta;
  const sign = delta > 0 ? "+" : "";
  return record.sku + " " + reason + " " + sign + delta + " 结存 " + record.onHand;
}

function freeUnits(record: StockRecord): number {
  return record.onHand - record.reserved;
}

function holdUnits(record: StockRecord, units: number): string {
  const free = freeUnits(record);
  if (units > free) {
    record.reserved += free;
    return record.sku + " 仅占用 " + free + "/" + units + " 可发 " + freeUnits(record);
  }
  record.reserved += units;
  return record.sku + " 占用 " + units + " 可发 " + freeUnits(record);
}

function releaseHold(record: StockRecord, units: number): string {
  const back = units > record.reserved ? record.reserved : units;
  record.reserved -= back;
  return record.sku + " 释放 " + back + " 可发 " + freeUnits(record);
}

function stockLevel(record: StockRecord, safetyStock: number): string {
  const free = freeUnits(record);
  if (free <= 0) return "缺货";
  if (free < safetyStock) return "偏低";
  return "充足";
}

function warehouseTotal(records: StockRecord[]): number {
  let total = 0;
  for (const record of records) total += record.onHand;
  return total;
}

function shortageList(records: StockRecord[], safetyStock: number): string {
  let report = "";
  for (const record of records) {
    if (freeUnits(record) < safetyStock) {
      if (report.length > 0) report += ";";
      report += record.sku + "=" + freeUnits(record);
    }
  }
  if (report.length === 0) return "无";
  return report;
}

export {
  openStock as makeStock,
  recordMovement as moveStock,
  freeUnits as availableUnits,
  holdUnits as reserveStock,
  releaseHold as releaseReservation,
  stockLevel as levelOfStock,
  warehouseTotal as totalOnHand,
  shortageList as lowStockReport,
};
