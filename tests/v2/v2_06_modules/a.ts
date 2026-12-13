import { log } from "./b.ts";
export let counter = 10;
export function bump(): void {
  counter = counter + 1;
}
export const label = (s: string): string => "<" + s + ">";
export interface Point { x: number; y: number }
log("a init");
