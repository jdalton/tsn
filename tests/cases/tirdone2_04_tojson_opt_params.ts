// bugs.md 12-04 (B): JSON.stringify calls a toJSON with optional parameters with every parameter passed.
class D {
  v = 3;
  toJSON(_?: unknown, ctx?: unknown) { return { v: this.v, noctx: ctx === undefined }; }
}
console.log(JSON.stringify(new D()));
console.log(JSON.stringify({ d: new D(), n: 1 }));
