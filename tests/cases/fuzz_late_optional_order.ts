// Fuzz bug 3 (seed 10794): an optional field assigned after construction goes after the literal's keys in Node, even when the literal
// itself is in declaration order (another literal of the type is out of order, so objects of it carry their own key order).
interface Rec { id: number; name: string; tags: string[]; note?: string; score?: number; }
let v: string = "";
const a: Rec = { name: v, tags: ["0", "-1"], note: v + "n", id: 0 };
const b: Rec = { id: 0, name: "?", tags: v.split("-"), score: 0 };
b.note = v.slice(0);
console.log(JSON.stringify(b), JSON.stringify(a));
interface Other { id: number; note?: string; score?: number; }
const c: Other = { id: 1, score: 2 };
console.log(JSON.stringify(c));
