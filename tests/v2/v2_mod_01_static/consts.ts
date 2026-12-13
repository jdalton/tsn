export const N = 42;
export const F = 0.1;
export const NEG = -0;
export const BIG = 12345678901234567890n;
export const S = "héllo ☃";
export const T = true;
export const U = undefined;
export const Z = null;
export let counter = 10;
export function bump(): number {
  counter = counter + 1;
  return counter;
}
export function twice(n: number): number {
  return n * 2;
}
export const tw = twice;
