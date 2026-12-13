// Tests forEach, spread, and Array.from: dump the parameters into an array and process them.
const params = new URLSearchParams("b=2&a=1&c=3&a=4");

params.forEach((value, name) => {
  console.log(name, "->", value);
});
let joined = "";
params.forEach((value) => {
  joined += value;
});
console.log(joined);
params.forEach((value, name, parent) => {
  if (name === "c") console.log(parent.size, parent === params, parent.get("a"));
});

const names = [...params.keys()];
const values = Array.from(params.values());
const entries = [...params];
const entries2 = Array.from(params.entries());
console.log(names.join(","), values.join(","), entries.length, entries2.length);
console.log(entries[1][0], entries[1][1], entries2[3].join("="));

// Array methods chained on.
const upper = names.map((n) => n.toUpperCase());
const big = values.filter((v) => Number(v) > 1);
const total = values.reduce((acc, v) => acc + Number(v), 0);
console.log(upper.join(""), big.join(","), total);
const sorted = [...params.keys()].sort();
console.log(sorted.join(","), names.join(","));

// Convert to an object (keeping the last of the same name) and back.
const obj: Record<string, string> = {};
for (const [k, v] of params) obj[k] = v;
console.log(Object.keys(obj).join(","), obj["a"], obj["b"]);
console.log(new URLSearchParams(obj).toString());

// Deduplicated names.
const unique = new Set<string>();
for (const k of params.keys()) unique.add(k);
console.log([...unique].join(","), unique.size);
