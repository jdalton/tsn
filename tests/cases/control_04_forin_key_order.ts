// Test for-in iterating an object's string keys in insertion order, building an execution trace from key order and accumulating per key.
interface NumBag { [key: string]: number }

const stock: NumBag = { zeta: 3, alpha: 7, mike: 2, beta: 5 };
let order = "";
let sum = 0;
let count = 0;
for (const key in stock) {
  order += key + ">";
  sum += stock[key];
  count++;
}
console.log("order", order);
console.log("count", count, "sum", sum);

const late: NumBag = {};
late["gamma"] = 11;
late["delta"] = 4;
late["epsilon"] = 8;
late["alpha"] = 1;
let lateOrder = "";
let skipped = 0;
let positive = 0;
for (const k in late) {
  lateOrder += k + ",";
  if (k.startsWith("e") || k === "delta") {
    skipped++;
    continue;
  }
  positive += late[k];
}
console.log("lateOrder", lateOrder);
console.log("skipped", skipped, "positive", positive);

interface Group { [key: string]: NumBag }
const groups: Group = {
  north: { a: 1, b: 2, c: 3 },
  south: { a: 10, c: 30 },
  west: { b: 5 },
};
let groupOrder = "";
let grand = 0;
for (const g in groups) {
  groupOrder += g + "[";
  const inner = groups[g];
  for (const k in inner) {
    groupOrder += k;
    grand += inner[k];
  }
  groupOrder += "]";
}
console.log("groupOrder", groupOrder);
console.log("grand", grand);
