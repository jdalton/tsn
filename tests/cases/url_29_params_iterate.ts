// Tests iterating URLSearchParams: for-of directly, keys(), values(), entries(), all in the original order.
const params = new URLSearchParams("first=1&second=2&first=3&third=");

for (const [name, value] of params) console.log("项", name, "[" + value + "]");
for (const name of params.keys()) console.log("名", name);
for (const value of params.values()) console.log("值", "[" + value + "]");
for (const [name, value] of params.entries()) console.log("对", name + "=" + value);
for (const entry of params) console.log(entry.length, entry[0], entry[1]);

// Count how many times each name appears.
const seen = new Map<string, number>();
for (const name of params.keys()) seen.set(name, (seen.get(name) ?? 0) + 1);
for (const [name, n] of seen) console.log(name, n);

// Sum the values.
let sum = 0;
for (const v of params.values()) if (v !== "") sum += Number(v);
console.log(sum);

// Nested iteration: two each on their own.
let pairsCount = 0;
for (const a of params.keys()) {
  for (const b of params.keys()) {
    if (a === b) pairsCount++;
  }
}
console.log(pairsCount);

// break and continue.
for (const [name, value] of params) {
  if (name === "second") continue;
  if (name === "third") break;
  console.log("留下", name, value);
}

// An empty one never enters the loop.
let ran = false;
for (const _ of new URLSearchParams()) ran = true;
console.log(ran);

// Iterate a URL's searchParams directly.
for (const [k, v] of new URL("http://h/?x=1&y=2").searchParams) console.log(k, v);
