// Fuzz bug 6, the other half: a subclass that overrides only the getter has no setter; in strict code (an ES module) the
// assignment throws "TypeError: Cannot set property d of #<C> which has only a getter".
export {};
class A {
  v = 1;
  get d(): number { return this.v * 2; }
  set d(x: number) { this.v = x; }
}
class C extends A {
  override get d(): number { return 7; }
}
const c = new C();
try {
  (c as A).d = 3;
  console.log("no throw");
} catch (e) {
  console.log(e instanceof TypeError, (e as Error).message);
}
console.log(c.v, c.d);
const xs: A[] = [new A(), c];
for (const x of xs) {
  try { x.d = 11; console.log("set", x.v); } catch (e) { console.log("threw", (e as Error).message); }
}
