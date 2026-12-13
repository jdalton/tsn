// Array elements with their own attributes (valtio's snapshot: Object.defineProperty(snap, i, { value, enumerable,
// configurable: true }) makes non-writable elements): writable / configurable per element, checked by every write.
"use strict";
const show = (what: string, f: () => unknown) => {
  try { console.log(what, JSON.stringify(f())); } catch (e) { console.log(what, "threw", (e as Error).constructor.name, (e as Error).message); }
};
const desc = (o: object, k: PropertyKey) => JSON.stringify(Object.getOwnPropertyDescriptor(o, k));

// valtio's snapshot
const src = [10, { x: 1 }, "s"];
const snap: unknown[] = [];
Reflect.ownKeys(src).forEach((key) => {
  if (Object.getOwnPropertyDescriptor(snap, key)) return;
  const value = Reflect.get(src, key);
  const { enumerable } = Reflect.getOwnPropertyDescriptor(src, key)!;
  Object.defineProperty(snap, key, { value, enumerable, configurable: true });
});
console.log(JSON.stringify(snap), snap.length, Array.isArray(snap), desc(snap, "0"), desc(snap, "length"));
show("write ro", () => { (snap as any)[0] = 1; return snap[0]; });
show("write past", () => { (snap as any)[3] = 4; return snap; });
show("reflect.set ro", () => Reflect.set(snap, "1", 5));
show("isFrozen", () => [Object.isFrozen(snap), Object.isSealed(snap)]);
show("keys", () => [Object.keys(snap), snap.map((x) => typeof x), snap.slice(1), [...snap].length]);
show("push", () => snap.push(9));
show("delete 0", () => { delete (snap as any)[0]; return [snap, 0 in snap]; });
show("rewrite 0", () => { (snap as any)[0] = "again"; return [snap[0], desc(snap, "0")]; });
show("length cut", () => { snap.length = 1; return [snap, desc(snap, "1")]; });
show("regrow", () => { (snap as any)[1] = "w"; return [snap, desc(snap, "1")]; });

// non-configurable elements
const a = [1, 2, 3, 4];
Object.defineProperty(a, 1, { configurable: false });
Object.defineProperty(a, 2, { writable: false, configurable: false });
console.log(desc(a, "1"), desc(a, "2"), desc(a, "3"));
show("redefine nc", () => Object.defineProperty(a, 1, { configurable: true }));
show("redefine ro value", () => Object.defineProperty(a, 2, { value: 30 }));
show("same value", () => { Object.defineProperty(a, 2, { value: 3 }); return a; });
show("writable again", () => Object.defineProperty(a, 2, { writable: true }));
show("nc to ro", () => { Object.defineProperty(a, 1, { writable: false }); return desc(a, "1"); });
show("reflect.defineProperty", () => Reflect.defineProperty(a, 1, { value: 7 }));
show("delete nc", () => delete (a as any)[1]);
show("reflect.deleteProperty nc", () => Reflect.deleteProperty(a, 1));
show("length past nc", () => { a.length = 2; return a; });
show("length to 3", () => { a.length = 3; return a; });
show("pop", () => { a.pop(); return a; });
show("write 0", () => { a[0] = 100; return a; });

// with an integrity level too
const b = [1, 2, 3];
Object.defineProperty(b, 0, { writable: false });
Object.preventExtensions(b);
show("noext define", () => Object.defineProperty(b, 5, { value: 1 }));
show("isFrozen 1", () => Object.isFrozen(b));
Object.defineProperty(b, 0, { configurable: false });
Object.defineProperty(b, 1, { writable: false, configurable: false });
Object.defineProperty(b, 2, { writable: false, configurable: false });
show("isFrozen 2", () => [Object.isFrozen(b), Object.isSealed(b)]);
const c = Object.freeze([1, 2]);
show("frozen redefine", () => Object.defineProperty(c, 0, { value: 9 }));
show("frozen same", () => { Object.defineProperty(c, 0, { value: 1 }); return c; });
show("frozen copyWithin", () => (c as number[]).copyWithin(0, 1));
const s = Object.seal([1, 2]);
show("sealed ro", () => { Object.defineProperty(s, 0, { writable: false }); return [desc(s, "0"), Object.isFrozen(s)]; });
show("sealed write", () => { (s as number[])[0] = 5; return s; });
show("sealed write 1", () => { (s as number[])[1] = 5; return s; });
show("sealed reflect.deleteProperty", () => Reflect.deleteProperty(s, 0));

// a fresh element defined plain, and a hole
const h: number[] = [];
Object.defineProperty(h, 2, { value: 1, writable: true, enumerable: true, configurable: true });
show("plain define", () => [h.length, 0 in h, desc(h, "2")]);
Object.defineProperty(h, 0, { value: 0, enumerable: true });
show("ro define", () => [desc(h, "0"), Object.keys(h)]);
show("copyWithin ro", () => h.copyWithin(0, 2));
