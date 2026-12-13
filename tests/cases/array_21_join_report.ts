// Test join: join order fields into CSV rows and a pipe-delimited report, counting string length, line count, and total amount.
interface Row { id: number; sku: string; qty: number; cents: number }

const rows: Row[] = [];
for (let i = 0; i < 12; i++) {
  rows.push({ id: 2100 + i, sku: "SKU-" + (10 + (i % 4)), qty: 1 + (i % 6), cents: 250 + ((i * 67) % 900) });
}

const header = ["id", "sku", "qty", "amount"].join(",");
const csvLines: string[] = [];
let amountTotal = 0;
for (const r of rows) {
  const amount = Math.floor((r.cents * r.qty) / 100);
  amountTotal += amount;
  csvLines.push([String(r.id), r.sku, String(r.qty), String(amount)].join(","));
}

const csv = csvLines.join(";");
const report = csvLines.join("\n");
const none: string[] = [];
const emptyJoin = none.join(",");
const repeated = ["x", "y", "z"].join("::");
const numbers = [1, 22, 333].join("/");

let commas = 0;
for (let i = 0; i < csv.length; i++) {
  if (csv.charAt(i) === ",") commas++;
}

console.log("header", header, header.length);
console.log("rows", csvLines.length, "total", amountTotal, "commas", commas);
console.log("first", csvLines[0]);
console.log("last", csvLines[csvLines.length - 1]);
console.log("csvLength", csv.length, "reportLines", report.split("\n").length);
console.log("empty", emptyJoin.length, "repeated", repeated, "numbers", numbers);
