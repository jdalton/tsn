// runtime errors of class and pattern operations are catchable Error objects
function show(label: string, f: () => void): void {
  try {
    f();
    console.log(label, "no error");
  } catch (e) {
    if (e instanceof Error) console.log(label, e.name, e.message, e instanceof TypeError, e instanceof ReferenceError);
    else console.log(label, "non-error", e);
  }
}
const five: any = 5;
show("extends", () => {
  class B extends five {}
  console.log(B);
});
class A {
  x: number;
  constructor() { this.x = 1; }
}
class D extends A {
  constructor(early: boolean) {
    if (early) {
      console.log("return before super");
      return;
    }
    super();
  }
}
show("this before super", () => { new D(true); });
show("super ok", () => { console.log(new D(false).x); });
class P {
  #v = 3;
  static read(o: any): number { return o.#v; }
}
show("private ok", () => { console.log(P.read(new P())); });
show("private missing", () => { console.log(P.read({})); });
let after = 0;
for (let i = 0; i < 3; i++) {
  try {
    if (i === 1) { const o: any = {}; o.missing(); }
    after += 10;
  } catch (e) {
    after += 1;
  } finally {
    after += 100;
  }
}
console.log("after", after);
