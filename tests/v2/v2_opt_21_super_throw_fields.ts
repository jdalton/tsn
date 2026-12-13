export {};
// Round 3 (w166): a derived class without a constructor whose parent constructor throws must not run its field
// initializers (the generated `constructor(...args) { super(...args); }` stops at super). The initializer below never
// checks for a pending exception itself (numeric only: no check is emitted), so a missing check after super shows.
let seq = 0;
function bump(): number {
  seq = seq + 1;
  return seq;
}
class Base {
  constructor(ok: boolean) {
    if (!ok) throw new Error("base refused");
  }
}
class D extends Base {
  n: number = bump();
}
class E extends D {
  m: number = bump() * 10;
}
const d = new D(true);
console.log("d", d.n, seq);
try {
  new D(false);
} catch (e) {
  console.log("caught", (e as Error).message, seq);
}
const e = new E(true);
console.log("e", e.n, e.m, seq);
try {
  new E(false);
} catch (err) {
  console.log("caught", (err as Error).message, seq);
}
console.log("seq", seq);
