// Union-group assertions that hold: after a discriminant check, an upcast to a member every variant is assignable to, `as unknown as`,
// and a literal. No check fires (and none is generated for the narrowed and literal ones).
interface Q { kind: "a"; v: number; w: string }
interface R { kind: "b"; s: string; t: number }
interface Any { kind: string }
type U = Q | R;
const us: U[] = [{ kind: "b", s: "x", t: 2 }, { kind: "a", v: 1, w: "q" }];
for (const u of us) {
  if (u.kind === "a") console.log("Q", (u as Q).v, (u as Q).w);
  else console.log("R", (u as R).s, (u as R).t);
  const g = u as Any;
  console.log(g.kind);
}
const q = us[1] as unknown as Q;
console.log(q.v);
const lit = { kind: "b", s: "lit", t: 9 } as U;
console.log(lit.kind);
