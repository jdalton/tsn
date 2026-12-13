// key in class instance: own fields (including those without initializers, useDefineForClassFields), methods, the parent's, and those on Object.prototype
class Base { b = 1; bm(): number { return this.b; } get acc(): number { return 2; } }
class R extends Base {
  options: string;
  parser!: string;
  maybe?: number;
  #secret = 3;
  constructor() { super(); this.options = "o"; }
  heading(t: string): string { return t + this.#secret; }
}
const r = new R();
const keys = ["options", "parser", "maybe", "b", "bm", "acc", "heading", "constructor", "toString", "hasOwnProperty", "nope", "#secret", "secret", ""];
for (const k of keys) console.log(k, k in r);
