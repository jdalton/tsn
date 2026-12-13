// A class method read as a value through an interface whose optional method returns a wider type (pi-tui's Component.handleMouse:
// Container returns TuiMouseDispatchResult, the interface says TuiMouseEventResult | undefined)
interface EvResult { handled?: boolean; capture?: boolean; render?: boolean }
interface Target { id: string }
interface DispatchResult extends EvResult { handled: true; target: Target; focusTarget?: Comp }
interface Comp { render(w: number): string[]; handleMouse?(y: number): EvResult | undefined }
class Container implements Comp {
  render(w: number): string[] { return ["c".repeat(w)]; }
  handleMouse(y: number): DispatchResult | undefined {
    if (y < 0) return undefined;
    return { handled: true, target: { id: "t" + y } };
  }
}
class Leaf implements Comp {
  render(w: number): string[] { return ["l"]; }
  handleMouse(y: number): EvResult | undefined { return y > 2 ? { handled: false, render: true } : undefined; }
}
class Plain implements Comp {
  render(w: number): string[] { return []; }
}
function dispatch(c: Comp, y: number): string {
  const r = c.handleMouse?.(y);
  if (!r) return "none";
  return `${r.handled} ${r.capture} ${r.render}` + ("target" in r ? " fwd " + (r as DispatchResult).target.id : "");
}
const cs: Comp[] = [new Container(), new Leaf(), new Plain()];
for (const c of cs) for (const y of [-1, 1, 3]) console.log(dispatch(c, y));
const f = cs[0].handleMouse;
const fr = f ? f.call(cs[0], 5) : undefined;
console.log(typeof f, fr ? `${fr.handled} ${fr.render}` : "-");
