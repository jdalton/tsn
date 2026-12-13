// Append buffers (rt/tsn2_str.h tsn2_str_app): a loop of `s += x` writes into the room of one buffer. Every string made on the
// way keeps its own contents: kept steps, two appends to the same string (only the newest one may write in place), reads in
// between (flattening), substrings of a buffer, two-byte parts, numbers, long parts (ropes), collections in between.
let seed = 7;
const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const sum = (s: string): number => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007; return h; };

// 1. the benchmark shape, and every 1000th step kept
let s = "";
const kept: string[] = [];
for (let i = 0; i < 100000; i++) { s = s + "x"; if (i % 1000 === 999) kept.push(s); }
console.log(s.length, sum(s), kept.length, kept.every((k, j) => k.length === (j + 1) * 1000 && k === s.slice(0, k.length)));

// 2. two appends to the same string: the older one must not see the newer one's units
let base = "";
for (let i = 0; i < 50; i++) base += String.fromCharCode(97 + (i % 26));
const a1 = base + "A", a2 = base + "B", a3 = a1 + "C", a4 = base + "D";
console.log(a1.slice(-3), a2.slice(-3), a3.slice(-3), a4.slice(-3), a1.length, a3.length);
let br = base;
const forks: string[] = [];
for (let i = 0; i < 200; i++) { const f = br + "<" + i + ">"; forks.push(f); if (i % 3 === 0) br = f; }
console.log(forks.map(sum).reduce((x, y) => (x * 7 + y) % 1000000007, 0), br.length);

// 3. reads in between: indexOf / charCodeAt / slice / ===, keys, numbers
let t = "start:";
let hits = 0;
for (let i = 0; i < 3000; i++) {
  t += i;
  if (i % 7 === 0) hits += t.indexOf("99") >= 0 ? 1 : 0;
  if (i % 11 === 0) hits += t.charCodeAt(t.length - 1);
  if (i % 13 === 0) { const o: Record<string, number> = {}; o[t.slice(-4)] = i; hits += Object.keys(o)[0].length; }
  t += ",";
}
console.log(t.length, sum(t), hits, t.slice(0, 20), t.slice(-12));

// 4. substrings of a buffer kept while it grows; long parts (ropes) and two-byte parts in between
let u = "";
const parts: string[] = [];
for (let i = 0; i < 5000; i++) {
  const r = rnd(20);
  if (r === 0) u += "日本" + i;
  else if (r === 1) u += "y".repeat(2000);
  else if (r === 2) u = u + "😀";
  else u += String.fromCharCode(33 + rnd(90));
  if (i % 50 === 0) parts.push(u.substring(u.length >> 1), u.slice(0, 40));
}
console.log(u.length, sum(u), parts.length, parts.map(sum).reduce((x, y) => (x * 7 + y) % 1000000007, 0));

// 5. many buffers alive at once while collections run (objects allocated in between)
const bufs: string[] = ["", "", "", "", "", "", "", ""];
const junk: { k: number; s: string }[] = [];
for (let i = 0; i < 200000; i++) {
  const j = i & 7;
  bufs[j] += j + ":" + (i % 10) + ";";
  if (i % 3 === 0) junk.push({ k: i, s: bufs[j].slice(-6) });
  if (junk.length > 1000) junk.length = 0;
}
console.log(bufs.map((b) => b.length).join(","), bufs.map(sum).join(","));

// 6. equality and hashing of strings built two ways; a string that fills its buffer exactly
const x1: string[] = [], x2: string[] = [];
let p = "", q = "";
for (let i = 0; i < 400; i++) { p += "k" + (i % 10); q = q.concat("k", String(i % 10)); x1.push(p); x2.push(q); }
const m = new Map<string, number>();
x1.forEach((k, i) => m.set(k, i));
console.log(x2.every((k, i) => m.get(k) === i && k === x1[i]), new Set([...x1, ...x2]).size);
