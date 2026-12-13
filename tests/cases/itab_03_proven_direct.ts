// Calls, reads and stores through an interface on a receiver whose producer is proven by data flow (a const initialised with
// `new C()`, also through an import-free module const and a never-reassigned let): an unguarded direct call of C's slot.
// Receivers that are not proven (a parameter, a reassigned let, a subclass instance) keep the guarded / table dispatch.
interface Greeter {
  count: number;
  greet(who: string): string;
  readonly kind: string;
}
class Plain implements Greeter {
  count = 0;
  greet(who: string) { this.count++; return "hello " + who; }
  get kind() { return "plain"; }
}
class Loud implements Greeter {
  count = 0;
  greet(who: string) { this.count += 2; return "HELLO " + who.toUpperCase(); }
  get kind() { return "loud"; }
}
class Louder extends Loud {
  greet(who: string) { this.count += 3; return super.greet(who) + "!!"; }
}
const g1: Greeter = new Plain();
let g2: Greeter = new Loud(); // never reassigned
let g3: Greeter = new Plain();
g3 = new Louder(); // reassigned: not proven
const g4: Greeter = new Louder(); // proven Louder (not Loud)
function use(g: Greeter, who: string): string { return g.greet(who) + "/" + g.kind; }
for (let i = 0; i < 3; i++) {
  console.log(g1.greet("a" + i), g2.greet("b" + i), g3.greet("c" + i), g4.greet("d" + i));
  g1.count += 10;
  g2.count = g2.count * 2;
}
console.log(g1.count, g2.count, g3.count, g4.count, g1.kind, g2.kind, g3.kind, g4.kind);
console.log(use(g1, "x"), use(g2, "y"), use(g3, "z"), use(g4, "w"));
// parameters: every call passes a proven Plain (proven), one call passes something else (not), the function is also used as a value (not)
function viaParam(g: Greeter, n: number): string { let s = ""; for (let i = 0; i < n; i++) s += g.greet("p" + i) + g.count + ";"; return s; }
const pp = new Plain();
console.log(viaParam(new Plain(), 2), viaParam(pp, 1));
function mixed(g: Greeter): string { return g.greet("m") + g.kind; }
console.log(mixed(new Plain()), mixed(new Louder()));
function asValue(g: Greeter): string { return g.greet("v") + g.kind; }
const fns = [asValue];
console.log(asValue(new Plain()), fns[0](new Loud()));
function nested(g: Greeter): string { return viaParam2(g); }
function viaParam2(g: Greeter): string { return g.greet("n") + g.count; }
console.log(nested(new Loud()), nested(new Loud()));
