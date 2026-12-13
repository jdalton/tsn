// Saves and reads back a batch of orders as text; lines that cannot be read are skipped and their reasons recorded.
import { type Order, decodeOrder, encodeOrder } from "./model.ts";

export interface LoadResult { orders: Order[]; errors: string[] }

export function saveAll(orders: Order[]): string {
  const lines: string[] = [];
  for (const o of orders) lines.push(encodeOrder(o));
  return lines.join("\n");
}

export function loadAll(text: string): LoadResult {
  const result: LoadResult = { orders: [], errors: [] };
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === "") continue;
    try {
      result.orders.push(decodeOrder(lines[i]));
    } catch (e) {
      result.errors.push("line " + (i + 1) + ": " + (e instanceof SyntaxError ? e.message : "unknown"));
    }
  }
  return result;
}

export function describe(v: unknown): string {
  return JSON.stringify(v, null, 1) ?? "undefined";
}
