class Pa<O = string> {
  sep: string;
  constructor(sep: string) { this.sep = sep; }
  static parse<O = string>(xs: string[]): O { const p = new Pa<O>(","); return p.run(xs); }
  run(xs: string[]): O { return xs.join(this.sep) as unknown as O; }
}
console.log(Pa.parse(["a", "b"]));
console.log(Pa.parse<string>(["c", "d"]));
