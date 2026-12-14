export {};
const seen: number[] = [];
class Outer {
  static #offset = 40;
  static { seen.push(Outer.#offset); }
  #number = 1;
  static #test(x: object) { return #number in x; }
  #inc() { return this.#number++ + Outer.#offset; }
  get #value() { return this.#number; }
  set #value(n: number) { this.#number = n; }
  tap() { return () => { this.#value += 1; return [this.#inc(), Outer.#test(this)].join("/"); }; }
  static accepts(x: object) { return Outer.#test(x); }
}
class Child extends Outer {
  #number = 22;
  get() { return () => this.#number; }
  static child(x: object) { return #number in x; }
}
const x = new Outer(), y = new Child(), f = x.tap(), g = y.tap();
console.log(seen.join(" "), f(), g(), y.get()(), f(), Outer.accepts(y), Child.child(x));
function make(k: number) {
  class Inner {
    #number = k;
    tap() { return () => this.#number; }
    static accepts(x: object) { return #number in x; }
  }
  return Inner;
}
const A = make(2), B = make(3), a = new A(), b = new B();
console.log(a.tap()(), b.tap()(), A.accepts(b), B.accepts(a), B.accepts(b));
const brands: Array<(x: object) => boolean> = [];
const objs: object[] = [];
for (let i = 0; i < 3; i++) {
  class Local {
    #number = i;
    static accepts(x: object) { return #number in x; }
  }
  objs.push(new Local());
  brands.push(Local.accepts);
}
for (const test of brands) console.log(objs.map(o => test(o)).join(","));

// A replaced class and its old instances retain distinct private names.
class Replaceable {
  #number = 33;
  read() { return () => this.#number; }
  static accepts(x: object) { return #number in x; }
}
const first = new Replaceable();
const read = first.read();
// @ts-ignore Reassigning a class binding is valid JavaScript.
Replaceable = class {
  #number = 44;
  read() { return () => this.#number; }
  static accepts(x: object) { return #number in x; }
};
const second = new Replaceable();
console.log(read(), second.read()(), Replaceable.accepts(first), Replaceable.accepts(second));
