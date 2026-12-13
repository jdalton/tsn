// A function whose name ends in a backslash, or has a line break in it (php-parser's lexer keeps its handlers in an object
// keyed by the character they handle: "\\": function () { … }): the generated C named the function in a `//` comment,
// which then ran on into the next line and swallowed a declaration.
export {};
const handlers: Record<string, (this: any, n: number) => number> = {
  "\\": function (n) { const a = n + 1; return a * 2; },
  "\n": function (n) { const a = n + 2; return a * 3; },
  "a\\": function (n) { let s = 0; for (let i = 0; i < n; i++) s += i; return s; },
  "\r\\": (n) => { const b = n * n; return b - 1; },
  " ": function (n) { const c = n | 0; return c + 7; },
};
for (const k of Object.keys(handlers)) console.log(JSON.stringify(k), handlers[k](5), JSON.stringify(handlers[k].name));
class Lexer {
  pos = 3;
  ["\\"](n: number): number { const v = this.pos + n; return v * 2; }
  static ["\\\n"](n: number): number { const v = n - 1; return v; }
  *["g\\"](n: number): Generator<number> { const first = n; yield first; yield first + this.pos; }
  async ["as\\"](n: number): Promise<number> { const w = await Promise.resolve(n); return w + this.pos; }
  get ["\\"+"x"](): number { const z = this.pos; return z + 1; }
}
const l = new Lexer();
console.log(l["\\"](4), Lexer["\\\n"](9), [...l["g\\"](2)].join(","), (l as any)["\\x"]);
l["as\\"](10).then(v => console.log(v));
const named = { ["\\"]: class { v = 1; m(): number { const q = this.v; return q + 1; } } };
console.log(new named["\\"]().m(), JSON.stringify(named["\\"].name));
