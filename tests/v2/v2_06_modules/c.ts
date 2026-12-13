export { twice as double } from "./b.ts";
export * from "./a.ts";
import { ping } from "./d.ts";
export function pong(n: number): number {
  return n <= 0 ? 0 : 1 + ping(n - 1);
}
console.log("c init");
