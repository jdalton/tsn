// A nullable function field converted to another nullable function representation (returning void | Promise<void> placed into a position returning unknown): a present value is wrapped through an adapter, undefined passes as-is
type Tok = { type: "a"; n: number } | { type: "b"; s: string };
interface O { walk?: (t: Tok) => void | Promise<void> }
interface P { walk?: (t: Tok) => unknown }
function use(o: O): P {
  const p: P = {};
  p.walk = o.walk;
  return p;
}
const seen: string[] = [];
const a = use({ walk: (t) => { seen.push(t.type); } });
const b = use({});
console.log(a.walk !== undefined, b.walk === undefined);
const r = a.walk ? a.walk({ type: "b", s: "x" }) : 0;
console.log(r === undefined, seen.join(","));
let p2: P = { walk: undefined };
p2.walk = b.walk;
console.log(p2.walk === undefined);
