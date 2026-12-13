import { bump, peek as look } from "./b.ts";
import * as B from "./b.ts";
import def, { Shape as BShape, counter } from "./b.ts";
import anon from "./c.ts";
import { type Pt, helper } from "./c.ts";
import { callLate } from "./d.ts";
export const name = "a-name";
export function helper2(x: number): number { return x * 2; }
class Shape { k: string; constructor(k: string) { this.k = k; } describe(): string { return "main-shape " + this.k; } }
const helperLocal = (n: number) => n + 100;
function useLocal(): number {
  const counter = 5; // A local variable and the imported counter share the same name
  return counter + look();
}
function shadow(bump: number): number { return bump + B.counter; }
console.log("main start", counter, B.counter, look());
bump(); B.bump();
console.log(counter, B.counter, look(), B.peek(), useLocal(), shadow(1));
const s1 = new Shape("x"); const s2 = new BShape(3); const s3 = new B.Shape(4);
console.log(s1.describe(), s2.describe(), s3.describe(), s2 instanceof BShape, s3 instanceof B.Shape);
console.log(def.label, def.n, anon(4), helper(2), helperLocal(1), B.Shape.made, BShape.kind());
const p: Pt = { x: 1, y: 2 };
console.log(p.x + p.y, name, B.name, [1, 2, 3].map(B.twice).join(","), [1, 2].map(helper).join(","));
const fs = [bump, B.bump];
for (const f of fs) f();
console.log(counter);
class Sub extends B.Shape { describe(): string { return "sub:" + super.describe(); } }
console.log(new Sub(9).describe(), B.Shape.made);
console.log(callLate());
