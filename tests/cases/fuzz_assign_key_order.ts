// Fuzz bug 2 (seeds 11387, 11474 and 7 others): Object.assign({}, src) copies the keys in the source object's own order
// (a literal written out of declaration order), not the declaration order; later sources only overriding existing keys keep it.
interface Rec { id: number; name: string; tags: string[]; note?: string; }
const r: Rec = { name: "n", tags: ["t"], id: 0 };
const o: Rec = Object.assign({}, r);
console.log(JSON.stringify(o), JSON.stringify(r));
const p: Rec = Object.assign({}, r, { name: "x" });
console.log(JSON.stringify(p));
const q: Rec = { name: "héllo", tags: ["a"], note: "日本", id: -38.125 };
console.log(JSON.stringify(Object.assign({}, q, { name: "ue" })), JSON.stringify(Object.assign({}, q)));
const d: Rec = { id: 3, name: "d", tags: [] };
console.log(JSON.stringify(Object.assign({}, d)));
