class P<O = string> {
  run(xs: string[]): O { return xs.join("+") as unknown as O; }
}
const C = P;
console.log(new C().run(["a","b"]));
const o = { P: P };
console.log(new o.P().run(["c"]));
