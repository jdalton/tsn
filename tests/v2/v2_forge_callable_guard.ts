// A guarded method can change shape while the receiver still has the same prototype.
export {};
const all: any[] = [];
class Step {
  n: number;
  constructor(n: number) { this.n = n; all.push(this); }
  add(i: number) { return this.n + i; }
}
function total(s: Step) {
  let n = 0;
  for (let i = 0; i < 9; i++) n += s.add(i);
  return n;
}
const step = new Step(3);
const plus = Step.prototype.add;
console.log(total(step));
Object.defineProperty(plus, "meta", { value: 1 });
console.log(total(step));
const sub = function(this: Step, v: number) { return this.n - v; };
const values: any[] = [sub, undefined, {}, null, 2, NaN, "x", [], true, sub.bind(new Step(8)), new Proxy(plus, {
  apply(target, self, args) { return Reflect.apply(target, self, args) * 2; }
}), plus];
for (const value of values) {
  all[0].add = value;
  try { console.log(total(step)); } catch (e) { console.log(e instanceof TypeError); }
}
let reads = 0;
Object.defineProperty(step, "add", { get() { ++reads; return reads % 2 ? plus : sub; } });
console.log(total(step), reads);
