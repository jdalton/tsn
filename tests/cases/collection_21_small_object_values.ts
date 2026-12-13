// Test the same small object used both as a Map/Record value and as a Set element.
interface P { x: number; y: number }
const m = new Map<string, P>();
const p = { x: 1, y: 2 };
m.set("a", p);
const q = m.get("a");
console.log(q === undefined ? 0 : q.x + q.y);
const r: Record<string, P> = { k: p };
r["j"] = { x: 5, y: 6 };
console.log(r.k.x, r["j"].y);
function mk(): P { return { x: 9, y: 9 }; }
const arr: P[] = [mk()];
const s2 = new Set<P>(arr); s2.add(arr[0]);
console.log(s2.size);
