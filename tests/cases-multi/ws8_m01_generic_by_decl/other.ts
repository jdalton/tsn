// A non-generic class with the same source name as a generic one elsewhere.
export class Box {
  n = 3;
  twice(): number { return this.n * 2; }
}
export class Pair<A, B> {
  a: A;
  b: B;
  constructor(a: A, b: B) { this.a = a; this.b = b; }
  swap(): Pair<B, A> { return new Pair(this.b, this.a); }
}
