// mutative: produce the next immutable state from draft mutations of nested objects, arrays, Maps and Sets, with
// patches and inverse patches, and apply the patches back.
import { create, apply, original, current, isDraft, unsafe, castDraft } from "mutative";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type State = { users: { id: number; name: string; tags: string[]; address: { city: string; zip: number } }[]; byId: Map<number, { score: number }>; flags: Set<string>; meta: { version: number; nested: { list: number[] } } };
let state: State = { users: Array.from({ length: 60 }, (_, id) => ({ id, name: word(), tags: [word(), word()], address: { city: word(), zip: rnd(99999) } })), byId: new Map(Array.from({ length: 60 }, (_, id) => [id, { score: rnd(100) }])), flags: new Set([word(), word()]), meta: { version: 0, nested: { list: [1, 2, 3] } } };
let h = 303, patchCount = 0, shared = 0;
for (let i = 0; i < 9000; i++) {
  const prev = state, [next, patches, inverse] = create(state, draft => {
    const k = rnd(8), u = draft.users[rnd(draft.users.length)];
    if (k == 0) u.name = word() + i; else if (k == 1) u.tags.push(word()); else if (k == 2) u.address.zip++; else if (k == 3 && draft.users.length < 90) draft.users.splice(rnd(draft.users.length), 0, { id: 1000 + i, name: word(), tags: [], address: { city: word(), zip: 1 } }); else if (k == 4 && draft.users.length > 40) draft.users.splice(rnd(draft.users.length), 1); else if (k == 5) { const e = draft.byId.get(rnd(60)); if (e) e.score += 1; draft.byId.set(100 + i % 20, { score: i }); } else if (k == 6) { draft.flags.add(word()); if (draft.flags.size > 12) draft.flags.delete([...draft.flags][0]); } else { draft.meta.nested.list.push(i); if (draft.meta.nested.list.length > 30) draft.meta.nested.list = draft.meta.nested.list.filter(x => x % 2 == 0).reverse(); }
    draft.meta.version++; if (i % 500 == 0) { shared += (isDraft(u) ? 1 : 0) + (original(u) === prev.users.find(x => x.id == u.id) ? 1 : 0) + current(draft).users.length; }
  }, { enablePatches: true, strict: false, enableAutoFreeze: i % 3 == 0 });
  patchCount += patches.length; const back = apply(next, inverse), again = apply(prev, patches);
  let s = patches.map(p => p.op[0] + (p.path as any[]).join(".")).join(",") + "|" + inverse.length + "|" + (JSON.stringify(back.users) === JSON.stringify(prev.users)) + (JSON.stringify(again.meta) === JSON.stringify(next.meta)) + "|" + (next.users === prev.users) + (next.byId === prev.byId) + (next.flags === prev.flags) + (next.meta.nested === prev.meta.nested) + "|" + next.users.length + ":" + next.byId.size + ":" + next.flags.size + ":" + Object.isFrozen(next);
  state = next; h = hash(h, s);
}
const arr = create([3, 1, 2], d => { d.sort(); d.push(4); }), viaUnsafe = create({ d: new Date(0), n: 1 }, d => { unsafe(() => { d.n = 2; }); }, { mark: (t: any) => t instanceof Date ? "immutable" : undefined } as any);
console.log("patches", patchCount, "shared", shared, "version", state.meta.version, arr.join(""), viaUnsafe.n, typeof castDraft, "hash", h);
