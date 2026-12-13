// tsn-expect-stop: `us[0] as Q`: the value is another member of the union, not Q
// A lying `as Q` on a union-group value that is an R: Node reads Q's fields as undefined; the shared struct would read them as 0 / ""
// (what tsn printed before), so the tag is checked and tsn stops explicitly
interface Q { kind: "a"; v: number; w: string }
interface R { kind: "b"; s: string; t: number }
type U = Q | R;
const us: U[] = [{ kind: "b", s: "x", t: 2 }, { kind: "a", v: 1, w: "q" }];
const ok = us[1] as Q;
console.log(ok.kind, ok.v, ok.w);
const q = us[0] as Q;
console.log(q.kind, q.v, q.w);
