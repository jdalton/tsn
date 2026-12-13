// Bug: after reading a getter / writing a setter (including static, interface, and overridden ones), no exception check is done, so after one throws the following statements still run.
class Box {
  private raw: number = 0;
  get value(): number {
    if (this.raw < 0) throw new Error("negative " + this.raw);
    return this.raw;
  }
  set value(v: number) {
    if (v > 100) throw new Error("too big " + v);
    this.raw = v;
  }
  get label(): string {
    if (this.raw === 0) throw new Error("no label");
    return "box" + this.raw;
  }
  setRaw(v: number): void { this.raw = v; }
  static count: number = 0;
  static get total(): number {
    if (Box.count === 0) throw new Error("empty total");
    return Box.count;
  }
  static set total(v: number) {
    if (v < 0) throw new Error("bad total " + v);
    Box.count = v;
  }
}
interface HasSize { readonly size: number; }
class Sized implements HasSize {
  private n: number;
  constructor(n: number) { this.n = n; }
  get size(): number {
    if (this.n < 0) throw new Error("bad size");
    return this.n;
  }
}
class Base {
  get kind(): string { return "base"; }
}
class Derived extends Base {
  get kind(): string { throw new Error("derived kind"); }
}
function msg(e: unknown): string { return e instanceof Error ? e.message : "?"; }

const box = new Box();
box.setRaw(-1);
try {
  const x = box.value;
  console.log("no throw, x=" + x);
} catch (e) { console.log("caught " + msg(e)); }
try {
  let y = 5;
  y = box.value;
  console.log("no throw, y=" + y);
} catch (e) { console.log("caught " + msg(e)); }
try {
  box.value = 500;
  console.log("no throw after set");
} catch (e) { console.log("caught " + msg(e)); }
box.setRaw(0);
try {
  const s = box.label;
  console.log("no throw, s=" + s);
} catch (e) { console.log("caught " + msg(e)); }
try {
  const t = Box.total;
  console.log("no throw, t=" + t);
} catch (e) { console.log("caught " + msg(e)); }
try {
  Box.total = -3;
  console.log("no throw static set");
} catch (e) { console.log("caught " + msg(e)); }
function readSize(h: HasSize): number {
  const n = h.size;
  console.log("size read " + n);
  return n;
}
try { readSize(new Sized(3)); readSize(new Sized(-1)); console.log("unreachable"); } catch (e) { console.log("caught " + msg(e)); }
function kindOf(b: Base): string {
  const k = b.kind;
  console.log("kind read " + k);
  return k;
}
try { kindOf(new Base()); kindOf(new Derived()); console.log("unreachable"); } catch (e) { console.log("caught " + msg(e)); }
// A getter in a function with no try: must propagate all the way to the caller.
function inner(b: Box): number {
  const v = b.value;
  console.log("inner continues " + v);
  return v + 1;
}
box.setRaw(-7);
try { console.log(inner(box)); } catch (e) { console.log("caught " + msg(e)); }
// In conditions, loop conditions, and return values.
function pick(b: Box): string {
  if (b.value > 0) return "pos";
  return "nonpos";
}
try { console.log(pick(box)); } catch (e) { console.log("caught " + msg(e)); }
function ret(b: Box): number { return b.value; }
try { console.log(ret(box)); } catch (e) { console.log("caught " + msg(e)); }
// The normal path is still correct.
box.setRaw(7);
box.value = 42;
console.log(box.value, box.label, pick(box));
Box.total = 9;
console.log(Box.total);
// finally also works as usual.
try {
  try { box.value = 1000; console.log("bad"); } finally { console.log("finally ran"); }
} catch (e) { console.log("caught " + msg(e)); }
