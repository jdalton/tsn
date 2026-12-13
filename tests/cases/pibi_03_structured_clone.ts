// structuredClone (pi's ai/src/models-store.ts: `structuredClone(entry)` of a models entry; settings-manager: of settings records):
// a deep copy; the copy shares nothing with the original.
interface Model { id: string; n: number; tags: string[]; cost?: { input: number } }
interface Entry { models: readonly Model[]; lastModified?: number; etag?: string }
const e: Entry = { models: [{ id: "a", n: 1, tags: ["x"] }, { id: "b", n: 2, tags: [], cost: { input: 3 } }], lastModified: 5 };
const c = structuredClone(e);
console.log(c.models[0].id, c !== e, c.models !== e.models, c.models[0].tags !== e.models[0].tags, JSON.stringify(c));
(c.models[0].tags as string[]).push("y");
console.log(e.models[0].tags.length, c.models[0].tags.length, c.etag, c.lastModified);
const s: Record<string, unknown> = { a: [1, { b: 2 }], u: undefined, z: null, t: true, q: "s" };
const s2 = structuredClone(s);
console.log(JSON.stringify(s2), s2.a !== s.a, Object.keys(s2).join(","), "u" in s2);
const shared = { k: 1 };
const withShared: Record<string, unknown> = { p: shared, q: shared, list: [shared] };
const ws = structuredClone(withShared);
console.log(ws.p === ws.q, ws.p !== shared, (ws.list as unknown[])[0] === ws.p);
console.log(structuredClone(42), structuredClone("str"), structuredClone([1, 2, 3]).join("+"), structuredClone(null));
const u8 = structuredClone(new Uint8Array([1, 2, 3]));
console.log(u8.length, u8[2], u8 instanceof Uint8Array);
const maybe: Entry | undefined = Math.random() < 2 ? e : undefined;
console.log(maybe ? structuredClone(maybe).models.length : -1);
