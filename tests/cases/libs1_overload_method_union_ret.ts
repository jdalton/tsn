// An overloaded method: the implementation's return value is a union (Box | number), and the call site gets Box per the overload
class Box {
  v: number;
  constructor(v: number) { this.v = v; }
  value(): number;
  value(n: number): Box;
  value(n?: number): Box | number {
    if (n === undefined) return this.v;
    return new Box(n);
  }
  show(): string { return "Box(" + this.v + ")"; }
}
const b = new Box(1);
console.log(b.value());
console.log(b.value(5).show());
console.log(b.value(7).value() + 1);
function pick(): number;
function pick(s: string): string;
function pick(s?: string): string | number { return s === undefined ? 42 : s + "!"; }
console.log(pick() + 1, pick("a").length);
