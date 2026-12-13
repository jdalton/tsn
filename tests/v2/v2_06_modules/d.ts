import { pong } from "./c.ts";
export function ping(n: number): number {
  return n <= 0 ? 0 : 10 + pong(n - 1);
}
console.log("d init, pong(3) =", pong(3));
