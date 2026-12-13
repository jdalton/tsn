// Map / Set keyed by numbers (rt/tsn2_coll.h): integers in int32 hash to themselves and probe with the upper hash bits
// mixed in, so sequential, strided and clustered keys, -0 / +0, NaN, non-integers and keys past int32 all find their entry,
// and the order stays the insertion order through deletes and growth.
const out: string[] = [];
const m = new Map<number, number>();
for (let i = 0; i < 5000; i++) m.set(i, i * 2);
for (let i = 0; i < 5000; i += 3) m.delete(i);
let s = 0, c = 0;
for (let i = 0; i < 5000; i++) { const v = m.get(i); if (v !== undefined) { s += v; c++; } }
out.push(`seq ${m.size} ${c} ${s} ${m.has(3)} ${m.has(4)}`);
for (let i = 0; i < 5000; i += 3) m.set(i, -i);
out.push(`order ${[...m.keys()].slice(0, 6).join()} ${[...m.keys()].slice(-3).join()}`);
// strides that share low bits
const st = new Map<number, string>();
for (let i = 0; i < 4096; i++) st.set(i * 1024, "v" + i);
for (let i = 0; i < 4096; i++) st.set(i * 65536 + 7, "w" + i);
let ok = 0;
for (let i = 0; i < 4096; i++) if (st.get(i * 1024) === "v" + i && st.get(i * 65536 + 7) === "w" + i) ok++;
out.push(`stride ${st.size} ${ok} ${st.get(1024 * 4096)}`);
// negatives, -0, NaN, non-integers, past int32
const k = new Map<number, string>();
const keys = [-1, -2147483648, 2147483647, 2147483648, -2147483649, 0.5, -0.5, 1e21, NaN, Infinity, -Infinity, 4294967295, 4294967296];
keys.forEach((x, i) => k.set(x, "k" + i));
k.set(-0, "zero");
out.push(`edge ${k.size} ${keys.map(x => k.get(x)).join()} ${k.get(0)} ${k.get(-0)} ${Object.is([...k.keys()].pop(), 0)}`);
out.push(`miss ${k.get(1)} ${k.get(-2147483647)} ${k.get(2147483649)} ${k.has(0.25)}`);
// a number key and the same digits as a string are different keys
const mix = new Map<any, number>([[1, 1], ["1", 2], [1.0, 3]]);
out.push(`mix ${mix.size} ${mix.get(1)} ${mix.get("1")}`);
// Set: clustered keys, delete all, reinsert
const set = new Set<number>();
for (let r = 0; r < 3; r++) {
  for (let i = 0; i < 3000; i++) set.add(r * 100000 + i);
  for (let i = 0; i < 3000; i += 2) set.delete(r * 100000 + i);
}
let n = 0; for (const x of set) n += x & 1;
out.push(`set ${set.size} ${n} ${set.has(100001)} ${set.has(100002)}`);
set.clear(); for (let i = 10; i > 0; i--) set.add(i); out.push(`re ${[...set].join()}`);
console.log(out.join("\n"));
