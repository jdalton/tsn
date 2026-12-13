// seamless-immutable: Immutable() deep freeze, set / setIn / merge / without / update / asMutable over generated records and lists.
import Immutable from "seamless-immutable";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let st: any = Immutable({ items: [], idx: {}, cfg: { depth: { a: 1 } } });
let h = 11, acc = 0, shared = 0;
for (let i = 0; i < 25000; i++) {
  const r = rnd(8), prev = st;
  if (r < 3) st = st.set("items", st.items.concat([{ id: i, v: rnd(100), tags: ["a", "b"] }]));
  else if (r < 4 && st.items.length) st = st.setIn(["items", rnd(st.items.length), "v"], i);
  else if (r < 5) st = st.setIn(["idx", "k" + rnd(30)], i);
  else if (r < 6) st = st.merge({ cfg: { depth: { b: rnd(9) } } }, { deep: true });
  else if (r < 7) st = st.update("idx", (x: any) => x.without("k" + rnd(30)));
  else st = st.set("items", st.items.filter((x: any) => x.v != rnd(100)));
  if (st.items.length > 150) st = st.set("items", st.items.slice(-40));
  if (st.cfg === prev.cfg) shared++;
  if (i % 500 == 0) { const m = st.asMutable({ deep: true }); acc += m.items.length; h = hash(h, JSON.stringify(m)); if (!Immutable.isImmutable(st.items)) acc += 1000; try { (st.items as any).push(1); } catch (e) { acc += 3; } }
}
console.log("shared", shared, "acc", acc, "hash", h);
