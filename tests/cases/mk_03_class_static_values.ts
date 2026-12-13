class P<O = string> {
  static parse<O = string>(xs: string[]): O { return xs.join(",") as unknown as O; }
  run(xs: string[]): O { return xs.join("+") as unknown as O; }
}
class L {
  static lex(s: string): string[] { return s.split(" "); }
  lex(s: string): string[] { return L.lex(s); }
}
const api = {
  L: L,
  lexer: L.lex,
  parser: P.parse,
};
console.log(api.lexer("a b c").length, api.parser(["x", "y"]));
console.log(new api.L().lex("q r").join("|"));
