// Tests padStart: format order numbers and amounts into fixed-width columns, and count the padding characters.
interface Order {
  seq: number;
  sku: string;
  cents: number;
}

const orders: Order[] = [
  { seq: 7, sku: "A1", cents: 1299 },
  { seq: 42, sku: "B22", cents: 350 },
  { seq: 315, sku: "C333", cents: 12000 },
  { seq: 1024, sku: "D4", cents: 99 },
  { seq: 99999, sku: "E55", cents: 4567 },
  { seq: 100000, sku: "F666", cents: 780 },
];

const lines: string[] = [];
let padded = 0;
let totalCents = 0;
for (let i = 0; i < orders.length; i++) {
  const o = orders[i];
  const id = String(o.seq).padStart(6, "0");
  const sku = o.sku.padStart(8, ".");
  const yuan = (o.cents / 100).toFixed(2).padStart(10, " ");
  padded += id.length - String(o.seq).length;
  padded += sku.length - o.sku.length;
  totalCents += o.cents;
  lines.push(id + "|" + sku + "|" + yuan);
}
console.log("orders", orders.length, "padded", padded, "cents", totalCents);
for (let i = 0; i < lines.length; i++) {
  console.log(lines[i]);
}
console.log("short", "42".padStart(3, "0"), "long", "abcdef".padStart(2, "0"));
console.log("emptyFill", "x".padStart(4, ""), "space", "y".padStart(3), "width", lines[0].length);
