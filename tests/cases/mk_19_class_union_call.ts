interface Br { type: "br"; raw: string }
interface Strong { type: "strong"; text: string }
class R {
  tag = "b";
  br(_t: Br): string { return "<br>"; }
  strong({ text }: Strong): string { return "<" + this.tag + ">" + text + "</" + this.tag + ">"; }
  hr(): void { console.log("hr R"); }
}
class T {
  br(): string { return ""; }
  strong({ text }: Strong): string { return text; }
  hr(): void { console.log("hr T"); }
}
function render(r: R | T, toks: (Br | Strong)[]): string {
  let out = "";
  for (const t of toks) {
    if (t.type === "br") out += r.br(t);
    else out += r.strong(t);
    r.hr();
  }
  return out;
}
const toks: (Br | Strong)[] = [{ type: "strong", text: "hi" }, { type: "br", raw: "\n" }];
console.log(render(new R(), toks));
console.log(render(new T(), toks));
