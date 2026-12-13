// AGO test library: functions over wide types (unknown / unions / dictionaries) that the hint files narrow.
export type Bag = Record<string, unknown>;

export function scale(x: unknown, k: number): number {
  if (typeof x === "number") return x * k;
  if (typeof x === "string") return Number(x) * k;
  return NaN;
}

export const area = ({ w, h = 1 }: Bag): number => {
  if (typeof w !== "number" || typeof h !== "number") return -1;
  return w * h;
};

export class Acc {
  total = 0;
  add(v: string | number): number {
    this.total += typeof v === "number" ? v : String(v).length;
    return this.total;
  }
}

export function label(v: unknown) {
  return typeof v === "string" ? v.toUpperCase() : String(v) + "!";
}

export const twice = (s: string | number) => (typeof s === "string" ? s + s : s * 2);

export function sum(xs: number[]): number {
  let s: number | string = 0;
  for (const x of xs) s = (s as number) + x;
  return s as number;
}

export function fib(n: unknown): number {
  if (typeof n !== "number" || n < 2) return typeof n === "number" ? n : 0;
  return fib(n - 1) + fib(n - 2);
}

// no type tests in the body: a narrowing hint leaves no unreachable branch, so it applies
export function addAll(a: unknown, b: unknown): number {
  return Number(a) + Number(b) * 2;
}

export const joinParts = ({ x, y, sep = "-" }: Record<string, unknown>): string => String(x) + String(sep) + String(y);
