// Test Map/Set/Record built in a function and returned (the objects inside must outlive the function's return), tables in closures, and tables still usable after an exception passes through iteration.
interface User { id: number; name: string; tags: string[] }
interface Pt { x: number; y: number }
function index(n: number): Map<number, User> {
  const out = new Map<number, User>();
  for (let i = 0; i < n; i++) {
    const u: User = { id: i, name: "user" + i + "-with-a-long-name", tags: ["t" + i, "common"] };
    out.set(u.id, u);
  }
  return out;
}
function group(users: Map<number, User>): Record<string, User[]> {
  const g: Record<string, User[]> = {};
  for (const u of users.values()) {
    const key = "m" + (u.id % 3);
    const list = g[key] ?? [];
    list.push(u);
    g[key] = list;
  }
  return g;
}
function tagSet(users: Map<number, User>): Set<string> {
  const s = new Set<string>();
  users.forEach((u) => { for (const t of u.tags) s.add(t + "!"); });
  return s;
}
function pick(users: Map<number, User>, id: number): User | undefined {
  const local = new Map<string, User>();
  for (const [k, u] of users) local.set("k" + k, u);
  const tmp: User = { id: -1, name: "temporary-user-object", tags: [] };
  local.set("tmp", tmp);
  return local.get(id < 0 ? "tmp" : "k" + id);
}
function points(n: number): Map<string, Pt> {
  const m = new Map<string, Pt>();
  for (let i = 0; i < n; i++) m.set("p" + i, { x: i, y: i * 2 });
  return m;
}
function fill(): number[] { const junk: number[] = []; for (let i = 0; i < 2000; i++) junk.push(i); return junk; }
const users = index(200);
fill();
const g = group(users);
fill();
const tags = tagSet(users);
console.log(users.size, Object.keys(g).join(","), g["m1"].length, g.m2[3].name, tags.size);
const p1 = pick(users, 7), p2 = pick(users, -1), p3 = pick(users, 9999);
fill();
console.log(p1?.name, p2?.name, p3?.name, p1 === users.get(7));
const pts = points(100); fill();
let sx = 0; for (const p of pts.values()) sx += p.x + p.y; console.log(sx);
// Table in a closure
function counter(): (k: string) => number {
  const seen = new Map<string, number>();
  return (k: string): number => { const n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return n; };
}
const c = counter(); c("a"); c("b"); fill(); console.log(c("a"), c("b"), c("c"));
// Exception passing through iteration
function risky(m: Map<number, User>, bad: number): number {
  let n = 0;
  for (const [k, u] of m) { if (k === bad) throw new Error("bad " + u.name); n++; }
  return n;
}
try { risky(users, 5); } catch (e) { console.log("caught", String(e)); }
try { users.forEach((u, k) => { if (k === 3) throw new Error("fe " + k); }); } catch (e) { console.log("caught", String(e)); }
try { for (const u of users.values()) { if (u.id === 2) throw new Error("inner"); } } catch (e) { console.log("caught", String(e)); }
// After the exception the table can still be compacted and iterated normally
for (let i = 0; i < 150; i++) users.delete(i);
for (let i = 1000; i < 1300; i++) users.set(i, { id: i, name: "n" + i, tags: [] });
let ks = 0; for (const k of users.keys()) ks += k; console.log(users.size, ks, risky(users, -1));
const w = new Map<User, number>();
function reg(): void { for (const u of users.values()) { if (u.id % 50 === 0) w.set(u, u.id); w.set({ id: u.id, name: "copy", tags: [] }, 1); } }
reg(); fill();
let sum = 0, copies = 0; for (const [u, v] of w) { sum += v; if (u.name === "copy") copies++; } console.log(w.size, sum, copies);
