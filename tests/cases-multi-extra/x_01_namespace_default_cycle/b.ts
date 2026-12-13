import { helper } from "./c.ts";
import { name as aName, helper2 } from "./main.ts";
export let counter = 0;
export const name = "b-name";
export function bump(): void { counter++; }
export function peek(): number { return counter * 10; }
export function twice(n: number): number { return helper(n) * 2; }
export function late(): string { return aName + helper2(2); }
export class Shape {
  static made = 0;
  static kind(): string { return "bshape"; }
  n: number;
  constructor(n: number) { this.n = n; Shape.made++; }
  describe(): string { return "b-shape " + this.n; }
}
function hidden(): number { return 7; }
export default { label: "dflt", n: hidden() };
console.log("b init", helper(1));
