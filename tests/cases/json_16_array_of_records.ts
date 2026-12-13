// Testing arrays of dictionaries and dictionaries of arrays: Record<string, number>[], Record<string, string[]>, nested dictionaries.
const rows = JSON.parse('[{"a":1,"b":2},{"b":20,"c":30},{},{"10":1,"2":2,"z":0}]') as Record<string, number>[];
for (const row of rows) {
  let sum = 0;
  for (const k of Object.keys(row)) sum += row[k];
  console.log(Object.keys(row).join(","), sum);
}
console.log(JSON.stringify(rows));

const totals: Record<string, number> = {};
for (const row of rows) {
  for (const k in row) totals[k] = (totals[k] ?? 0) + row[k];
}
console.log(JSON.stringify(totals));

const groups: Record<string, string[]> = JSON.parse('{"fruit":["apple","pear"],"veg":["kale"],"none":[]}');
for (const g of Object.keys(groups)) console.log(g, groups[g].length, groups[g].join("+"));
groups["veg"].push("leek");
groups["new"] = ["x"];
console.log(JSON.stringify(groups));

const nested: Record<string, Record<string, number>> = JSON.parse('{"x":{"a":1},"y":{"b":2,"c":3},"z":{}}');
let count = 0;
for (const outer of Object.keys(nested)) count += Object.keys(nested[outer]).length;
console.log(count, nested["y"]["c"], JSON.stringify(nested));

interface Entry { name: string; props: Record<string, string> }
const entries = JSON.parse('[{"name":"one","props":{"color":"red"}},{"name":"two","props":{}}]') as Entry[];
entries[1].props["size"] = "L";
console.log(entries.map((e) => e.name + ":" + Object.keys(e.props).join("/")).join(" "));
console.log(JSON.stringify(entries));

const flags: Record<string, boolean> = JSON.parse('{"on":true,"off":false}');
console.log(flags["on"], flags["off"], flags["missing"] === undefined, JSON.stringify(flags));

const back = JSON.parse(JSON.stringify(rows)) as Record<string, number>[];
console.log(back.length, back[1]["c"], Object.keys(back[3]).join(","), JSON.stringify(back) === JSON.stringify(rows));

const made: Record<string, number>[] = [];
for (let i = 0; i < 3; i++) {
  const r: Record<string, number> = {};
  r["i"] = i;
  r["sq"] = i * i;
  made.push(r);
}
console.log(JSON.stringify(made), JSON.stringify(made, null, 1).length);
