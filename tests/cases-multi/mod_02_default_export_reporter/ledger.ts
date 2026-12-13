// Bank statement module: provides the current period's reconciliation entries, direction-based aggregation and closing-balance check; amounts are in cents.
export interface Entry {
  label: string;
  direction: string;
  cents: number;
}

export const OPENING_BALANCE_CENTS = 1250000;

export function entries(): Entry[] {
  const rows: Entry[] = [];
  rows.push({ label: "客户回款 A", direction: "收入", cents: 328000 });
  rows.push({ label: "客户回款 B", direction: "收入", cents: 176500 });
  rows.push({ label: "供应商货款", direction: "支出", cents: 214000 });
  rows.push({ label: "平台服务费", direction: "支出", cents: 38600 });
  rows.push({ label: "退款冲正", direction: "支出", cents: 12750 });
  rows.push({ label: "利息收入", direction: "收入", cents: 4200 });
  rows.push({ label: "设备采购", direction: "支出", cents: 96000 });
  rows.push({ label: "尾款回收", direction: "收入", cents: 88000 });
  return rows;
}

export function sumByDirection(rows: Entry[], direction: string): number {
  let total = 0;
  for (const row of rows) {
    if (row.direction === direction) total += row.cents;
  }
  return total;
}

export function countByDirection(rows: Entry[], direction: string): number {
  let count = 0;
  for (const row of rows) {
    if (row.direction === direction) count += 1;
  }
  return count;
}

export function closingBalance(rows: Entry[]): number {
  return OPENING_BALANCE_CENTS + sumByDirection(rows, "收入") - sumByDirection(rows, "支出");
}
