// immer: a reducer over a nested state (objects, arrays, Map, Set) driven by generated actions; drafts are produced with and
// without patches, patches are applied to a second copy, and structural sharing is checked.
import { produce, produceWithPatches, applyPatches, enablePatches, enableMapSet, original, current, isDraft, freeze } from "immer";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
enablePatches(); enableMapSet();
type Todo = { id: number; title: string; done: boolean; tags: string[]; sub: { n: number; notes: string[] } };
type State = { todos: Todo[]; byUser: { [k: string]: { count: number; last: number } }; filter: string; stats: { added: number; removed: number; toggled: number }; seen: Set<string>; index: Map<number, string> };
let state: State = freeze({ todos: [], byUser: {}, filter: "all", stats: { added: 0, removed: 0, toggled: 0 }, seen: new Set<string>(), index: new Map<number, string>() }, true);
let shadow: State = state;
let nextId = 1, h = 13, shared = 0, patches = 0, drafts = 0;
function step(d: State, kind: number): void {
  switch (kind) {
    case 0: case 1: case 2: { const u = word(); d.todos.push({ id: nextId, title: word() + " " + word(), done: false, tags: [word()], sub: { n: 0, notes: [] } }); d.index.set(nextId, u); nextId++;
      const b = d.byUser[u]; if (b) { b.count++; b.last = nextId; } else d.byUser[u] = { count: 1, last: nextId }; d.stats.added++; d.seen.add(u); if (d.todos.length > 120) { d.index.delete(d.todos[0].id); d.todos.shift(); d.stats.removed++; } break; }
    case 3: case 4: if (d.todos.length) { const t = d.todos[rnd(d.todos.length)]; t.done = !t.done; t.sub.n++; d.stats.toggled++; if (isDraft(t)) drafts++; } break;
    case 5: if (d.todos.length > 40) { const k = rnd(d.todos.length); const t = d.todos[k]; d.index.delete(t.id); d.todos.splice(k, 1); d.stats.removed++; } break;
    case 6: if (d.todos.length) { const t = d.todos[rnd(d.todos.length)]; t.tags.push(word()); if (t.tags.length > 4) t.tags.shift(); t.sub.notes = [...t.sub.notes.slice(-2), word()]; } break;
    case 7: d.filter = ["all", "done", "open"][rnd(3)]; break;
    case 8: if (d.todos.length > 3) { const o = original(d)!; h = hash(h, String(o.todos.length)); d.todos.sort((a, b) => a.sub.n - b.sub.n || a.id - b.id); } break;
    default: if (d.todos.length) { const c = current(d); h = hash(h, c.filter + c.todos[0].title); for (const t of d.todos) if (t.done && t.sub.n > 3) t.title = t.title.toUpperCase(); }
  }
}
for (let i = 0; i < 12000; i++) {
  const kind = rnd(10), prev = state;
  if (i % 4 == 0) { const [next, p, inv] = produceWithPatches(state, (d: State) => step(d, kind)); state = next; patches += p.length + inv.length; shadow = applyPatches(shadow, p); }
  else { state = produce(state, (d: State) => step(d, kind)); shadow = state; }
  if (prev.todos.length && state.todos.length && prev.todos[0] === state.todos[0]) shared++;
  if (prev.stats === state.stats) shared++;
}
const add = produce((d: { n: number; xs: number[] }, v: number) => { d.n += v; d.xs.push(v); });
let s2 = { n: 0, xs: [] as number[] };
for (let i = 0; i < 3000; i++) s2 = add(s2, i % 7);
h = hash(h, JSON.stringify(state.todos.slice(0, 20)) + JSON.stringify(state.byUser) + [...state.seen].sort().join() + state.index.size);
console.log("todos", state.todos.length, "stats", JSON.stringify(state.stats), "shared", shared, "patches", patches, "drafts", drafts, "same", JSON.stringify(shadow.todos) === JSON.stringify(state.todos), "n", s2.n, s2.xs.length, "hash", h);
