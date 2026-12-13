// Test collecting each entry of a dictionary or Map into a [key, value] array and processing it: sort, filter, convert back.
const scores: Record<string, number> = { carol: 71, alice: 90, bob: 85, 10: 1, 2: 2 };
const entries = Object.entries(scores);
console.log(entries.length, entries[0][0], entries[0][1], entries[2][0], entries.map((e) => e[0] + "=" + e[1]).join(","));
const top = Object.entries(scores).filter((e) => e[1] >= 85).map((e) => e[0]);
console.log(top.join(","));
const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
console.log(sorted[0][0], sorted[sorted.length - 1][0]);

const tags: Record<string, string> = { color: "red", size: "xl" };
const tagPairs = Object.entries(tags);
console.log(tagPairs.map((p) => p.join(":")).join(";"), tagPairs[1][0].length + tagPairs[1][1].length);

const stock = new Map<string, number>([["pen", 3], ["ink", 0], ["pad", 12]]);
const stockPairs = [...stock];
const fromEntries = Array.from(stock.entries());
console.log(stockPairs.length, stockPairs[2][0], stockPairs[2][1], fromEntries.filter((p) => p[1] > 0).map((p) => p[0]).join(","));
for (const [name, count] of stockPairs) if (count === 0) console.log("out of", name);
const byId = new Map<number, string>([[7, "seven"], [3, "three"]]);
const idPairs = [...byId.entries()];
console.log(idPairs[0][0] + 1, idPairs[0][1].toUpperCase(), idPairs[1][0], idPairs.length);
const rebuilt = Object.fromEntries(Object.entries(tags));
console.log(rebuilt["color"], Object.keys(rebuilt).length);
