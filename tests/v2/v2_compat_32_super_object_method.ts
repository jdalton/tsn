// `super` in a method / accessor of an object literal: its home object is the literal's object, and super.x starts at that
// object's current prototype (set by __proto__ or later by Object.setPrototypeOf). shift-reducer's gen/adapt.js.
export {};
const base: any = {
  greet(n: string) { return "hello " + n + " from " + this.who; },
  get kind() { return "base"; },
  set v(x: number) { this._v = x * 2; },
  who: "base",
};
const o: any = {
  __proto__: base,
  who: "o",
  greet(n: string) { return super.greet(n) + "!"; },
  get kind() { return "derived of " + super.kind; },
  set v(x: number) { super.v = x + 1; },
  later() { return [1, 2].map((k) => super.greet("arrow" + k)).join(" | "); },
  ["comp" + "uted"]() { return super.kind; },
  missing() { return super.nope; },
};
console.log(o.greet("x"), o.kind);
o.v = 4;
console.log(o._v, Object.prototype.hasOwnProperty.call(o, "_v"), base._v);
console.log(o.later(), o.computed(), o.missing());

const p: any = { greet(n: string) { return super.greet(n) + "?"; }, who: "p" };
Object.setPrototypeOf(p, base);
console.log(p.greet("y"));
// the home stays the literal's object when the method is borrowed
const q: any = { greet: p.greet, who: "q" };
console.log(q.greet("z"));
// each evaluation of the literal has its own home
function make(proto: any, tag: string) {
  const x: any = { show() { return tag + ":" + super.kind; } };
  Object.setPrototypeOf(x, proto);
  return x;
}
const a = make(base, "a"), b = make({ kind: "plain" }, "b");
console.log(a.show(), b.show());
// super.toString with no prototype of ours: Object.prototype's
const r = { toString() { return "r/" + super.toString(); } };
console.log(String(r));
try {
  const s: any = { f() { return super.f(); } };
  Object.setPrototypeOf(s, null);
  s.f();
} catch (e: any) {
  console.log(e instanceof TypeError);
}
