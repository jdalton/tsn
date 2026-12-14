import { B } from "./b.ts";
export class A {
  static #offset = 23;
  #n = 2;
  static #has(x: object) { return #n in x; }
  static test(x: object) { return A.#has(x); }
  #inside() { return this.#n + A.#offset; }
  check(x: B) { return () => this.#inside() + (B.test(x) ? 1 : 0); }
}
