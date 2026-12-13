// Literal unions as keys, tuples, interface extension chains, Record<K, V> in generics.
export const Sizes = ["s", "m", "l"] as const;
export type Size = (typeof Sizes)[number];
export const PRICE: Record<Size, number> = { s: 1, m: 2, l: 3 };
export function price(size: Size): number { return PRICE[size]; }
export interface Entity { readonly id: string; readonly at: string }
export interface Versioned extends Entity { readonly version: number; readonly a: string; readonly b: string }
export interface Audited extends Versioned { readonly by: string }
export function stamp(e: Entity): string { return e.id + "@" + e.at; }
export function tag(v: Versioned): string { return stamp(v) + "#" + v.version; }
export function countBy<T, K extends string>(items: T[], keyOf: (item: T) => K): Record<K, number> {
  const out = {} as Record<K, number>;
  for (const item of items) { const key = keyOf(item); out[key] = (out[key] ?? 0) + 1; }
  return out;
}
export function outer(n: number): number[] {
  let acc = 0;
  const log: number[] = [];
  function add(x: number): void { acc += x; log.push(acc); }
  function twice(x: number): void { add(x); add(x); }
  add(n); twice(2);
  acc = 100;
  add(1);
  const run = (f: (x: number) => void) => f(5);
  run(add);
  return log;
}
