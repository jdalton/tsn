// A parent-class method replaced on a particular instance (marked's use reassigns a method on a tokenizer instance): the parent struct has a slot storing the replacement function.
// The subclass struct (pi's MarkdownTokenizer extends Tokenizer, with its own fields here) must start the same as the parent so the call site reads correctly.
class Base<T> {
  tag: T;
  constructor(tag: T) { this.tag = tag; }
  space(src: string): string { return "base-space(" + src + ")"; }
  url(src: string): string { return "base-url(" + src + ")"; }
}
class Mine extends Base<string> {
  extra = 42;
  more: string[] = ["a"];
  override url(src: string): string { return "mine-url(" + super.url(src) + ")" + this.extra; }
}
function patch(t: Base<string>) {
  const prev = t.space;
  t.space = (src: string) => "patched-" + prev.call(t, src);
}
const b = new Base<string>("b");
const m = new Mine("m");
patch(m);
const all: Base<string>[] = [b, m];
for (const t of all) console.log(t.space("x"), t.url("y"), t.tag);
console.log(m.extra, m.more.length);
