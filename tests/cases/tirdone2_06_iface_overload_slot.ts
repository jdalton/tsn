// bugs.md 12-04 (B): an interface method with two overloads: every overload's call converts to the one implementation slot.
interface P {
  f(x: number): string;
  f(x: string, y: number): string;
}
class Q implements P {
  f(x: number | string, y?: number): string { return typeof x + ":" + x + ":" + y; }
}
const p: P = new Q();
console.log(p.f(1));
console.log(p.f("a", 2));
