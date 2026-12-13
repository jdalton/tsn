// Object spread inside an object literal whose destination is a union of object types: the variant is picked from the
// fields the whole literal ends up with (spread properties plus the written ones; later ones override).
interface M { id: string; cost: number }
type T = { kind: "a"; id: string; cost: number; extra: string } | { kind: "b"; id: string };
function f(ms: M[]): T[] {
  return ms.map((m) => ({ ...m, kind: "a", extra: "e" + m.id }));
}
const base = { kind: "b" as const, id: "z" };
const ts: T[] = [...f([{ id: "x", cost: 1 }, { id: "y", cost: 2 }]), { ...base }, { ...base, id: "w" }];
for (const t of ts) {
  if (t.kind === "a") console.log(t.kind, t.id, t.cost, t.extra);
  else console.log(t.kind, t.id);
}
// the discriminant comes from the spread
const k = { kind: "a" as const, id: "q", cost: 9 };
const u: T = { ...k, extra: "from-spread" };
console.log(u.kind, u.kind === "a" ? u.extra : "");
