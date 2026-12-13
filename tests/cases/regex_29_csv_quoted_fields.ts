// Test the sticky-plus-global exec loop: parse quoted CSV (quotes may contain commas and quotes represented by two quotes).
function parseCsvLine(line: string): string[] {
  const field = /(?:"((?:[^"]|"")*)"|([^,]*))(,|$)/y;
  const out: string[] = [];
  field.lastIndex = 0;
  while (true) {
    const m = field.exec(line);
    if (m === null) {
      break;
    }
    const quoted = m[1];
    out.push(quoted !== undefined ? quoted.replace(/""/g, '"') : (m[2] ?? "").trim());
    if (m[3] === "") {
      break;
    }
  }
  return out;
}

const lines: string[] = [
  `id,name,comment`,
  `1,"Wang, Fang","said ""hello"" twice"`,
  `2,  Li Lei  ,`,
  `3,"",plain`,
  `,,`,
  `4,"multi word",  "quoted, with comma"`,
];
for (const line of lines) {
  const cells = parseCsvLine(line);
  console.log(cells.length, cells.map((c) => "[" + c + "]").join(" "));
}

const table = lines.slice(1, 4).map((l) => parseCsvLine(l));
console.log(table.map((r) => r[1]).join(" / "));
console.log(table.filter((r) => /^\d+$/.test(r[0]) && r[2] !== "").length);
const gy = /\d+,?/gy;
console.log("1,2,3,x,4".match(gy)!.join(" "), gy.lastIndex, gy.sticky && gy.global);
