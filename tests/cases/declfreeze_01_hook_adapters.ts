// Fields of a class instance read by name through a dynamic value: the read hook (generated in the final assembly) boxes function-valued
// fields, registering adapters and decode functions while it is built; with JSON in use. All of it must be declared (bug ledger 134 / 246 / 265).
class Box {
  n = 3;
  label = "b";
  add = (x: number): number => x + this.n;
  greet(s: string): string {
    return s + this.label;
  }
}
class Pair {
  left: Box = new Box();
  id = 7;
  pick = (k: string): string => k.toUpperCase();
}
const v: any = new Box();
const p: unknown = new Pair();
const f = v.add;
console.log(v.n, v.label, typeof f, f(4));
const q = p as any;
console.log(q.id, q.left.n, typeof q.pick, q.pick("x"));
console.log(JSON.stringify({ k: 1, s: "x" }));
const back: { a: number; b: string } = JSON.parse('{"a":2,"b":"y"}');
console.log(back.a, back.b);
