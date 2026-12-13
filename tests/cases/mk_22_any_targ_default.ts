class Hooks<P = string, R = string> {
  tag = "h";
  wrap(x: string): string { return "[" + this.tag + ":" + x + "]"; }
}
interface Opts<P = string, R = string> { hooks?: Hooks<P, R> | null; gfm?: boolean }
function getDefaults<P = string, R = string>(): Opts<P, R> { return { hooks: null, gfm: true }; }
let defaults: Opts<any, any> = getDefaults();
function setOpts(o: Opts<any, any>) { defaults = o; }
class Lexer<P = string, R = string> {
  options: Opts<P, R>;
  constructor(options?: Opts<P, R>) { this.options = options || defaults; }
  run(s: string): string { return this.options.hooks ? this.options.hooks.wrap(s) : s + (this.options.gfm ? "!" : "?"); }
}
console.log(new Lexer().run("a"));
setOpts({ hooks: new Hooks(), gfm: false });
console.log(new Lexer().run("b"), new Lexer({ gfm: false }).run("c"));
