// Bug (bug1 report 2.5): small objects whose fields are never mutated are stored by value (copied everywhere), so the answer to "is it the same object" is wrong:
// as Map/Set keys they cannot be found, after being handed to unknown/object the comparison is false, comparing two objects directly with === does not compile to C, and indexOf/includes on object arrays are unsupported.
interface P { x: number; y: number }
interface Tag { name: string }
interface Seg { from: P; to: P }

// 1. As Map / Set / WeakMap keys (key type is object, unknown).
const k = { id: 1 };
const m = new Map<object, number>();
m.set(k, 5);
m.set({ id: 1 }, 6);
console.log(m.get(k), m.has(k), m.has({ id: 1 }), m.size);
const seen = new Set<unknown>();
const p1: P = { x: 1, y: 2 };
const p2: P = { x: 1, y: 2 };
seen.add(p1); seen.add(p1); seen.add(p2); seen.add(1); seen.add("1");
console.log(seen.size, seen.has(p1), seen.has({ x: 1, y: 2 }));
const wm = new WeakMap<object, string>();
const t1: Tag = { name: "a" };
wm.set(t1, "first");
console.log(wm.get(t1), wm.has({ name: "a" }));

// 2. Direct comparison: ===, !==, via another variable, via a function, via a nullable type.
const p3 = p1;
console.log(p1 === p2, p1 === p3, p1 !== p2, p1 == p3, p1 != p3);
function same(a: P | undefined, b: P | undefined): boolean { return a === b; }
function pick(first: boolean): P { return first ? p1 : p2; }
console.log(same(p1, p1), same(p1, p2), same(undefined, undefined), same(p1, undefined), pick(true) === p1, pick(false) === p1);
let cur: P | null = null;
const wasNull = cur === p1;
cur = p1;
console.log(wasNull, cur === p1, cur === p2, cur !== null);

// 3. Compare again after handing to a place with an undetermined type.
const u1: unknown = p1;
const u2: unknown = p1;
const u3: unknown = p2;
const o1: object = t1;
console.log(u1 === u2, u1 === u3, o1 === t1, u1 === p1);
const pair1: [string, P] = ["a", p1];
const pair2: [string, P] = ["b", p1];
console.log(pair1[1] === pair2[1], pair1[1] === p2, pair1[0] === pair2[0]);

// 4. Find by identity in an array.
const pts: P[] = [p1, p2, p1];
console.log(pts.indexOf(p2), pts.indexOf(p1), pts.lastIndexOf(p1), pts.includes(p2), pts.includes({ x: 1, y: 2 }), pts.indexOf({ x: 1, y: 2 }));
const found = pts.find((q) => q.y === 2);
console.log(found === p1, pts[1] === p2, pts[2] === pts[0], pts.filter((q) => q === p1).length);

// 5. Small objects nested in other objects.
const seg: Seg = { from: p1, to: p2 };
const seg2: Seg = { from: p1, to: p1 };
console.log(seg.from === p1, seg.to === p1, seg.from === seg2.to, seg === seg2);

// 6. Compare by identity and use as keys in generics.
function sameT<T>(a: T, b: T): boolean { return a === b; }
function indexOfT<T>(xs: T[], x: T): number { return xs.indexOf(x); }
class Registry<T> {
  private items: Set<T> = new Set<T>();
  private order: Map<T, number> = new Map<T, number>();
  add(x: T): boolean { if (this.items.has(x)) return false; this.items.add(x); this.order.set(x, this.items.size); return true; }
  rank(x: T): number { return this.order.get(x) ?? -1; }
}
const ta: Tag = { name: "a" };
const tb: Tag = { name: "a" };
console.log(sameT(ta, ta), sameT(ta, tb), indexOfT([ta, tb], tb), sameT(1, 1), sameT("x", "y"));
const reg = new Registry<Tag>();
const r1 = reg.add(ta); const r2 = reg.add(ta); const r3 = reg.add(tb);
console.log(r1, r2, r3, reg.rank(ta), reg.rank(tb), reg.rank({ name: "a" }));

// 7. switch on an object.
function which(q: P): string { switch (q) { case p1: return "p1"; case p2: return "p2"; default: return "other"; } }
console.log(which(p1), which(p2), which({ x: 1, y: 2 }));

// 8. Small objects not used by identity work normally (reading fields, copying around).
interface Size { w: number; h: number }
const sizes: Size[] = [{ w: 1, h: 2 }, { w: 3, h: 4 }];
const s0 = sizes[0];
function area(s: Size): number { return s.w * s.h; }
console.log(area(s0) + area(sizes[1]), sizes.map((s) => s.w).join(","));
