// Test s.split(regex): split CSV lines with non-uniform delimiters, as well as splitting with groups and with a count limit.
const rows: string[] = [
  "id, name ,score",
  "1;Zhang San ;88",
  "2 ,Li Si,  92",
  "3\tWang Wu\t79",
];

let total = 0;
for (const row of rows) {
  const cells = row.split(/\s*[,;\t]\s*/);
  console.log(cells.length, cells.map((c) => `<${c}>`).join(""));
  const n = Number(cells[2]);
  if (!Number.isNaN(n)) {
    total += n;
  }
}
console.log("total", total);

console.log("a1b22c333d".split(/\d+/).join("|"));
console.log("a1b22c333d".split(/(\d+)/).join("|"));
console.log("one  two   three".split(/\s+/, 2).join("|"));
console.log("2024-05-17T08:30:00".split(/[-T:]/).map((p) => Number(p)).reduce((a, b) => a + b, 0));
console.log("abc".split(/(?:)/).join(","));
console.log("".split(/,/).length, "".split(/(?:)/).length);
console.log(",a,,b,".split(/,/).length, ",a,,b,".split(/,/).join("|"));
console.log("no separators".split(/;/).length);
console.log("camelCaseWordsHere".split(/(?=[A-Z])/).join(" "));
console.log("k1=v1&k2=v2&k3".split(/[=&]/, 4).join(" "));
