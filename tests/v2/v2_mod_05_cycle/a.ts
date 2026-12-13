import { B, names } from "./b.ts";
export const label = "a" + "b";
export const TABLE = { x: 1, y: { z: "deep" } };
export class A {
  static kind = "kind-a";
  hi(): string { return "hi " + names.length; }
}
export function makeB(): B { return new B(); }
