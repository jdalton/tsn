// Tests split: parse pipe-delimited product records, compute each line's amount, and count lines with an abnormal field count.
interface Order {
  name: string;
  qty: number;
  price: number;
}

const raw: string[] = [
  "apple|3|120",
  "banana|12|35",
  "coffee|2|480",
  "tea|5|90",
  "bad-row",
  "rice|10|55",
  "apple|1|120",
  "milk|4|",
  "bread|2|75|extra",
  "eggs|6|40",
];

let revenue = 0;
let items = 0;
let badRows = 0;
const names: string[] = [];
const totals: number[] = [];
for (let i = 0; i < raw.length; i++) {
  const parts = raw[i].split("|");
  if (parts.length !== 3) {
    badRows++;
    continue;
  }
  const name = parts[0];
  const qty = Number(parts[1]);
  const price = Number(parts[2]);
  if (name === "" || parts[1] === "" || parts[2] === "" || Number.isNaN(qty) || Number.isNaN(price)) {
    badRows++;
    continue;
  }
  const amount = qty * price;
  items += qty;
  revenue += amount;
  names.push(name);
  totals.push(amount);
}
const pairs: string[] = [];
for (let i = 0; i < names.length; i++) {
  pairs.push(names[i] + "=" + totals[i]);
}
console.log("rows", raw.length, "valid", names.length, "bad", badRows);
console.log("items", items, "revenue", revenue);
console.log("amounts", pairs.join(","));
console.log("bytes", "a,b,c".split("").join("-"), "limited", "a|b|c|d".split("|", 2).join("+"));
console.log("empty", "".split(",").length, "leading", "|a|".split("|").length);
