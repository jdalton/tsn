// immutability-helper: update() with $set / $push / $unshift / $splice / $merge / $apply / $unset / $toggle / $add / $remove on nested generated state, structural sharing checked.
import update from "immutability-helper";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let state: any = { users: [], tags: new Set<string>(), map: new Map<string, number>(), meta: { count: 0, name: "x", flags: { a: false } } };
let h = 5, shared = 0, acc = 0;
for (let i = 0; i < 40000; i++) {
  const r = rnd(10), prev = state;
  if (r < 3) state = update(state, { users: { $push: [{ id: i, name: "u" + rnd(1000), tags: [] }] } });
  else if (r < 5 && state.users.length) { const k = rnd(state.users.length); state = update(state, { users: { [k]: { tags: { $push: ["t" + rnd(10)] }, name: { $apply: (s: string) => s + "!" } } } }); }
  else if (r < 6 && state.users.length > 3) state = update(state, { users: { $splice: [[rnd(state.users.length), 1]] } });
  else if (r < 7) state = update(state, { meta: { count: { $set: i }, flags: { a: { $apply: (b: boolean) => !b } } } });
  else if (r < 8) state = update(state, { tags: { $add: ["g" + rnd(20)] }, map: { $add: [["m" + rnd(20), i]] } });
  else if (r < 9) state = update(state, { tags: { $remove: ["g" + rnd(20)] } });
  else state = update(state, { meta: { $merge: { name: "n" + rnd(5) }, $unset: [] } });
  if (state.users.length > 200) state = update(state, { users: { $set: state.users.slice(-50) } });
  if (state.meta === prev.meta) shared++;
  if (i % 1000 == 0) { h = hash(h, JSON.stringify(state.users.slice(0, 5)) + state.meta.count + [...state.tags].sort().join(",") + [...state.map.keys()].sort().join(",")); acc += state.users.length; }
}
console.log("shared", shared, "acc", acc, "hash", h);
