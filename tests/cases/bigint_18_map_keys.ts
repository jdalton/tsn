// bigint as Map keys: equality by value.
const m = new Map<bigint, string>();
m.set(1n, "one");
m.set(2n ** 64n, "two^64");
m.set(-(2n ** 64n), "neg");
m.set(10n ** 30n, "ten^30");
m.set(0n, "zero");
console.log(m.size, m.get(1n), m.get(2n ** 64n), m.get(1n << 64n), m.get(18446744073709551616n));
console.log(m.get(10n ** 15n * 10n ** 15n), m.get(-(1n << 64n)), m.get(2n), m.has(-0n), m.has(10n ** 30n + 1n));
m.set(4294967296n * 4294967296n, "again");
console.log(m.size, m.get(2n ** 64n));
console.log(m.delete(BigInt("1000000000000000000000000000000")), m.size, m.has(10n ** 30n));
for (const [k, v] of m) console.log(k, v);
const keys = Array.from(m.keys());
console.log(keys.join(" "));
const counts = new Map<bigint, number>();
for (let i = 0n; i < 50n; i++) {
  const k = (i * i * 2n ** 60n) % (7n * 2n ** 60n);
  counts.set(k, (counts.get(k) ?? 0) + 1);
}
for (const [k, v] of counts) console.log(`${k}: ${v}`);
const byName = new Map<string, bigint>();
byName.set("a", 2n ** 90n);
byName.set("b", -1n);
console.log(byName.get("a"), byName.get("b"), byName.get("c") === undefined);
