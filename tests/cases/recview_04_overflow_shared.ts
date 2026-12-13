// Keys added through a dictionary view that are not fields of the struct belong to the object: a later view of the same object (another
// call) and a dynamic read of it see them, in insertion order after the fields.
type User = { id: number; name: string };
function tag(r: Record<string, unknown>, k: string, v: unknown): void {
  r[k] = v;
}
function dump(r: Record<string, unknown>): string {
  return Object.entries(r).map(([k, v]) => k + "=" + JSON.stringify(v)).join(" ");
}
const u: User = { id: 1, name: "ann" };
u.id = 2;
tag(u, "role", "admin");
tag(u, "tags", ["a", "b"]);
console.log(dump(u));
tag(u, "role", "owner");
tag(u, "name", "bea");
console.log(dump(u), u.name);
const any: any = u;
console.log(any.role, any.id);
