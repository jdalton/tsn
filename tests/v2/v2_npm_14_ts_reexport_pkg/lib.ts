export * from "pk";
export { b as bee } from "pk";
export const own = "own";
export function over(a: number): string;
export function over(a: string): string;
export function over(a: number | string): string {
  return "over:" + a;
}
