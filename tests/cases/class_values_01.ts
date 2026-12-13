// The class itself as a value
class Counter { n = 0; inc(by: number): number { this.n += by; return this.n; } }
class Big extends Counter { inc(by: number): number { this.n += by * 10; return this.n; } }
const C = Counter;
const c2 = new C();
console.log(c2.inc(5));
function make<T>(K: new () => T): T { return new K(); }
console.log(make(Counter).inc(1), make(Big).inc(1));
const kinds: (typeof Counter)[] = [Counter, Big];
for (const K of kinds) { const o = new K(); console.log(o.inc(2), o instanceof Big); }
function pick(big: boolean): typeof Counter { return big ? Big : Counter; }
console.log(new (pick(true))().inc(3), typeof C);
