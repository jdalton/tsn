export const inc = (x: number): number => x + 1;
export const same = inc;
export const named = function hello(a: number, b: number): number { return a * b; };
export const anon = function (): string { return "anon"; };
export let mutable = (s: string): string => s + "!";
export function swap(): void {
  mutable = (s: string): string => s + "?";
}
export const fact = function f(n: number): number { return n <= 1 ? 1 : n * f(n - 1); };
export const keep = function k(): string { const o = { a: [1, 2, 3].map((x) => x * 2) }; return JSON.stringify(o) + typeof k; };
