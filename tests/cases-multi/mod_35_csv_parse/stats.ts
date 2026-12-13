// Statistics module: computes column-wise sum, mean, extremes, grouped summaries and counts on the CSV table, all using integers or floor division.
import type { CsvRow, CsvTable } from "./parser.ts";
import { cellAt, columnIndex } from "./parser.ts";

export interface GroupTotal {
  key: string;
  total: number;
}

export function numericColumn(table: CsvTable, name: string): number[] {
  const index = columnIndex(table, name);
  const values: number[] = [];
  for (const row of table.rows) {
    values.push(Number(cellAt(row, index)));
  }
  return values;
}

export function sumOf(values: number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

export function averageOf(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.floor(sumOf(values) / values.length);
}

export function minOf(values: number[]): number {
  if (values.length === 0) return 0;
  let best = values[0];
  for (const value of values) {
    if (value < best) best = value;
  }
  return best;
}

export function maxOf(values: number[]): number {
  if (values.length === 0) return 0;
  let best = values[0];
  for (const value of values) {
    if (value > best) best = value;
  }
  return best;
}

export function groupTotals(table: CsvTable, keyName: string, valueName: string): GroupTotal[] {
  const keyIndex = columnIndex(table, keyName);
  const valueIndex = columnIndex(table, valueName);
  const keys: string[] = [];
  const totals: number[] = [];
  for (const row of table.rows) {
    const key = cellAt(row, keyIndex);
    const value = Number(cellAt(row, valueIndex));
    const found = keys.indexOf(key);
    if (found >= 0) {
      totals[found] += value;
    } else {
      keys.push(key);
      totals.push(value);
    }
  }
  const result: GroupTotal[] = [];
  for (let i = 0; i < keys.length; i++) {
    result.push({ key: keys[i], total: totals[i] });
  }
  result.sort((a: GroupTotal, b: GroupTotal): number => b.total - a.total);
  return result;
}

export function countBy(table: CsvTable, name: string): GroupTotal[] {
  const index = columnIndex(table, name);
  const counts: Record<string, number> = {};
  for (const row of table.rows) {
    const key = cellAt(row, index);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const result: GroupTotal[] = [];
  for (const key of Object.keys(counts)) {
    result.push({ key, total: counts[key] });
  }
  result.sort((a: GroupTotal, b: GroupTotal): number => {
    if (b.total !== a.total) return b.total - a.total;
    return a.key < b.key ? -1 : 1;
  });
  return result;
}
