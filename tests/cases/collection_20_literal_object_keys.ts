// Test untyped object literals as Map/Set keys: they are still compared by identity.
interface U { id: number; name: string }
const m = new Map<U, number>();
const u = { id: 1, name: "a" };
m.set(u, 1);
console.log(m.get(u), m.has({ id: 1, name: "a" }));
const s = new Set<U>();
s.add(u); s.add(u);
console.log(s.size);
