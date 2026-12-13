class H<P = string> {
  static s = new Set(['a', 'b']);
  v?: P;
  pre(x: P) { return x; }
}
const h = new H();
console.log(H.s.has('a'), h.pre("q"));
