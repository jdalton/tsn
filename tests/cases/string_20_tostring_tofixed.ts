// Tests toString and toFixed on numbers: convert cents to amounts, keep decimals, and output numbers in different bases.
interface Item {
  id: number;
  name: string;
  cents: number;
}

const items: Item[] = [
  { id: 1, name: "pen", cents: 199 },
  { id: 15, name: "notebook", cents: 1250 },
  { id: 16, name: "bag", cents: 4999 },
  { id: 31, name: "lamp", cents: 8900 },
  { id: 32, name: "mug", cents: 750 },
  { id: 255, name: "desk", cents: 15999 },
];

const rows: string[] = [];
let totalCents = 0;
let fixedChars = 0;
for (let i = 0; i < items.length; i++) {
  const it = items[i];
  const amount = (it.cents / 100).toFixed(2);
  const yuan = (it.cents / 100).toFixed(0);
  fixedChars += amount.length + yuan.length;
  totalCents += it.cents;
  rows.push(it.id.toString() + " hex=" + it.id.toString(16) + " " + it.name + " " + amount);
}
console.log("items", items.length, "totalCents", totalCents);
console.log("totalYuan", (totalCents / 100).toFixed(2));
console.log("fixedChars", fixedChars);
for (let i = 0; i < rows.length; i++) {
  console.log(rows[i]);
}
console.log("zeros", (0).toString(), (0).toFixed(2), (0.5).toFixed(1));
console.log("round", (2.345).toFixed(2), (1.005).toFixed(2), (9.999).toFixed(2));
console.log("radix", (8).toString(2), (255).toString(16), (100).toString());
