// Test generating and summarizing CSV: write a sales record, read it back, sum by region, and write the summary to another file.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-36-"));

interface Sale {
  region: string;
  units: number;
  price: number;
}

const regions = ["north", "south", "east", "west"];
const csv = path.join(root, "sales.csv");
fs.writeFileSync(csv, "region,units,price\n");
for (let i = 0; i < 40; i++) {
  const region = regions[(i * 5 + 1) % 4];
  fs.appendFileSync(csv, region + "," + ((i * 7) % 13 + 1) + "," + (10 + (i % 6) * 2.5) + "\n");
}
const rows: Sale[] = [];
const lines = fs.readFileSync(csv, "utf8").split("\n");
for (let i = 1; i < lines.length; i++) {
  if (lines[i].length === 0) continue;
  const cols = lines[i].split(",");
  rows.push({ region: cols[0], units: Number(cols[1]), price: Number(cols[2]) });
}
console.log(lines[0], rows.length);
const summary = path.join(root, "summary.csv");
let out = "region,units,revenue\n";
let grand = 0;
for (const r of regions) {
  let units = 0;
  let revenue = 0;
  for (const s of rows) {
    if (s.region === r) {
      units += s.units;
      revenue += s.units * s.price;
    }
  }
  grand += revenue;
  out += r + "," + units + "," + revenue.toFixed(2) + "\n";
}
fs.writeFileSync(summary, out);
process.stdout.write(fs.readFileSync(summary, "utf8"));
console.log("grand " + grand.toFixed(2), fs.statSync(csv).size, fs.statSync(summary).size);
fs.rmSync(root, { recursive: true });
