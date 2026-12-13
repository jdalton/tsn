// Small reproductions of pi-tui idioms (tui.ts, oklab.ts, select-list.ts, terminal-image.ts)
interface Component { render(w: number): string[]; handleInput?(data: string): void }
class Box implements Component {
  got = "";
  render(w: number): string[] { return ["x".repeat(w)]; }
  handleInput(data: string): void { this.got += data; }
  feed(d: string): void {
    const h = (this as Component).handleInput;
    if (h) h.call(this, d);
  }
}
const b = new Box();
b.feed("ab"); b.feed("c");
console.log(b.got, b.render(3).join("|"));
console.log([1, 8, 27].map(Math.cbrt).join(","));
function range(r: { startIndex: number; endIndex: number }): number {
  const { startIndex, endIndex } = r;
  let s = 0;
  for (let i = startIndex; i < endIndex; i++) s += i;
  return s;
}
console.log(range({ startIndex: 2, endIndex: 6 }));
type Proto = "kitty" | "iterm2" | null;
function pick(p: string): Proto | undefined {
  return p === "kitty" ? p : p === "none" ? null : undefined;
}
console.log(pick("kitty"), pick("none"), pick("other"));
