// mobx-state-tree: typed models with references, arrays and maps, actions and views, snapshots, JSON patches recorded
// with onPatch, applySnapshot / applyPatch round trips and getSnapshot comparisons.
import { types, getSnapshot, applySnapshot, onPatch, applyPatch, clone, destroy, type Instance } from "mobx-state-tree";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const Tag = types.model("Tag", { id: types.identifier, label: types.string });
const Task = types.model("Task", { id: types.identifierNumber, title: types.string, done: false, prio: types.optional(types.enumeration(["low", "mid", "high"]), "low"), tags: types.array(types.reference(Tag)) })
  .views((s) => ({ get score() { return (s.done ? 0 : 1) * (s.prio == "high" ? 3 : s.prio == "mid" ? 2 : 1) + s.tags.length; } }))
  .actions((s) => ({ toggle() { s.done = !s.done; }, setPrio(p: "low" | "mid" | "high") { s.prio = p; }, addTag(t: Instance<typeof Tag>) { if (!s.tags.includes(t)) s.tags.push(t); } }));
const Board = types.model("Board", { tags: types.map(Tag), tasks: types.array(Task), next: 1 })
  .views((s) => ({ get open() { return s.tasks.filter((t) => !t.done).length; }, get total() { return s.tasks.reduce((a, t) => a + t.score, 0); } }))
  .actions((s) => ({ add(title: string) { s.tasks.push({ id: s.next++, title }); }, tag(id: string) { if (!s.tags.has(id)) s.tags.put({ id, label: id.toUpperCase() }); return s.tags.get(id)!; }, drop(i: number) { destroy(s.tasks[i]); } }));
const b = Board.create({});
const patches: any[] = []; onPatch(b, (p) => { patches.push(p); });
let h = 101;
for (let i = 0; i < 2000; i++) {
  const n = b.tasks.length;
  switch (rnd(6)) { case 0: case 1: b.add(word() + " " + rnd(100)); break; case 2: if (n) b.tasks[rnd(n)].toggle(); break; case 3: if (n) b.tasks[rnd(n)].setPrio((["low", "mid", "high"] as const)[rnd(3)]); break; case 4: if (n) b.tasks[rnd(n)].addTag(b.tag(word())); break; default: if (n > 20 && rnd(2)) b.drop(rnd(n)); }
  h = (h * 31 + b.open * 3 + b.total) | 0;
  if (i % 200 == 0) console.log(i, b.tasks.length, b.open, b.total, b.tags.size, patches.length, JSON.stringify(patches[patches.length - 1]));
}
const snap = getSnapshot(b); const json = JSON.stringify(snap); h = hash(h, json);
const c = clone(b); console.log("clone same", JSON.stringify(getSnapshot(c)) == json);
const replay = Board.create({}); for (const p of patches) applyPatch(replay, p);
console.log("replay same", JSON.stringify(getSnapshot(replay)) == json, patches.length);
applySnapshot(c, { tags: {}, tasks: [{ id: 1, title: "only" }], next: 2 }); console.log(JSON.stringify(getSnapshot(c)), c.total);
console.log("len", json.length, "hash", h);
