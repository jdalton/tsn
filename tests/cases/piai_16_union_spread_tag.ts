// A union-typed spread whose discriminant is overwritten (formerly reject_34: tsn refused it). The literal `{ ...p, kind: "a" }` has a union
// type itself, so the group members are stored as dictionaries (insertion-ordered) and the output matches Node.
type A = { kind: "a"; n: number };
type B = { kind: "b"; n: number; s: string };
const xs: (A | B)[] = [{ kind: "a", n: 1 }, { kind: "b", n: 2, s: "x" }];
const ys = xs.map((p) => ({ ...p, kind: "a" as const }));
console.log(JSON.stringify(ys));
