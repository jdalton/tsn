import { A } from "./a.ts";
try { console.log(A.test({})); } catch (e) { console.log("TDZ", e instanceof ReferenceError); }
export class B {
  static #offset = 45;
  #n = 4;
  static #has(x: object) { return #n in x; }
  static test(x: object) { return B.#has(x); }
  #inside() { return this.#n + B.#offset; }
  check(x: A) { return () => this.#inside() + (A.test(x) ? 1 : 0); }
}
