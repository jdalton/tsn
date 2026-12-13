// docs/REPORT-escape.md: the counterpart of escape_01: here the program compares dynamic values by identity, so a never-written
// small object boxed into unknown must keep its identity (stored by pointer): the same box compares equal, a copy does not.
interface Pt { x: number; y: number }
const mk = (x: number, y: number): Pt => ({ x, y });
const p = mk(1, 2);
const q = mk(1, 2);
const u1: unknown = p;
const u2: unknown = p;
const u3: unknown = q;
console.log(u1 === u2, u1 === u3, u1 === p);
const seen = new Set<unknown>();
seen.add(u1);
console.log(seen.has(p), seen.has(q), seen.has(u2));
const arr: unknown[] = [p, q];
console.log(arr.indexOf(p), arr.indexOf(q), arr.includes(mk(1, 2)));
