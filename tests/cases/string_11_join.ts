// Tests join: join records into CSV lines and report lines, and count the characters per line and the total length.
interface Row {
  id: string;
  name: string;
  qty: number;
}

const rows: Row[] = [
  { id: "A-01", name: "apple", qty: 3 },
  { id: "A-02", name: "banana", qty: 12 },
  { id: "B-07", name: "coffee", qty: 2 },
  { id: "B-08", name: "tea", qty: 5 },
  { id: "C-11", name: "rice", qty: 10 },
];

const csvLines: string[] = [];
const reportParts: string[] = [];
const ids: string[] = [];
let totalQty = 0;
for (let i = 0; i < rows.length; i++) {
  const r = rows[i];
  csvLines.push([r.id, r.name, String(r.qty)].join(","));
  reportParts.push(r.id + ":" + r.name + ":" + r.qty);
  ids.push(r.id);
  totalQty += r.qty;
}
const csv = csvLines.join("\n");
const report = reportParts.join(" | ");
console.log("rows", rows.length, "qty", totalQty, "csvChars", csv.length);
console.log("csv");
console.log(csv);
console.log("report", report);
console.log("ids", ids.join("/"), "idsChars", ids.join("").length);
console.log("empty", [].join(",") === "", "single", ["x"].join(","), "sep", ["a", "b", "c"].join(""));
const compact = ["2024", "05", "06"].join("");
console.log("compact", compact, compact.length, ["1", "2", "3"].join("-"));
