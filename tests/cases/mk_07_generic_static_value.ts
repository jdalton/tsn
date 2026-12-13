class Pa<O = string> {
  static parse<O = string>(xs: string[]): O { return xs.join(",") as unknown as O; }
}
const f = Pa.parse<string>;
console.log(f(["a"]));
const g = Pa.parse;
console.log(g(["b","c"]));
