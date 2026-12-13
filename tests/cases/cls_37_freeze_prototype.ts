// Object.freeze(Class.prototype) as a statement (@noble/curves's Field(), weierstrass()): the method table cannot be modified anyway
class P { x: number; constructor(x: number) { this.x = x; } double(): P { return new P(this.x * 2); } }
function make(k: number): typeof P {
  class Q extends P { triple(): number { return this.x * 3 * k; } }
  Object.freeze(Q.prototype);
  return Q;
}
Object.freeze(P.prototype);
const Q = make(2);
const q = new Q(5);
console.log(q.double().x, q instanceof P, new P(1).double().x);
