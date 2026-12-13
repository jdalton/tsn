// Tests boundary arguments of various methods (2): negative numbers, beyond length, empty string, and the whole string, on strings containing emoji.
const s = "一二😀三四";
function show(x: string): string {
  return "[" + x + "]" + x.length;
}
const idx: number[] = [-100, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 100];
let line = "";
for (const i of idx) line += show(s.charAt(i)) + " ";
console.log(line);
line = "";
for (const i of idx) line += (isNaN(s.charCodeAt(i)) ? "NaN" : s.charCodeAt(i).toString(16)) + " ";
console.log(line);
line = "";
for (const i of idx) line += show(s.at(i) ?? "∅") + " ";
console.log(line);
line = "";
for (const i of idx) line += show(s.slice(i)) + " ";
console.log(line);
line = "";
for (const i of idx) line += show(s.slice(0, i)) + " ";
console.log(line);
line = "";
for (const i of idx) line += show(s.substring(i, 3)) + " ";
console.log(line);
line = "";
for (const i of idx) line += show(s.substr(i, 2)) + " ";
console.log(line);
line = "";
for (const i of idx) line += s.indexOf("三", i) + "/" + s.lastIndexOf("二", i) + "/" + s.indexOf("\ude00", i) + " ";
console.log(line);
line = "";
for (const i of idx) line += (s.startsWith("😀", i) ? "S" : "-") + (s.endsWith("😀", i) ? "E" : "-") + (s.includes("😀", i) ? "I" : "-") + " ";
console.log(line);
line = "";
for (const i of idx) line += show(s.padStart(i, "😀")) + " ";
console.log(line);
line = "";
for (const i of idx) line += s.split("", i).length + "/" + s.split("😀", i).length + " ";
console.log(line);
let grid = 0;
for (const a of idx) {
  for (const b of idx) {
    const x = s.slice(a, b);
    const y = s.substring(a, b);
    const z = s.substr(a, b);
    grid = (grid * 31 + x.length * 49 + y.length * 7 + z.length) % 1000000007;
    if (x.length > 0) grid = (grid + x.charCodeAt(0) + x.charCodeAt(x.length - 1)) % 1000000007;
  }
}
console.log(grid);
console.log(show("".slice(-1, 1)), show("".charAt(0)), "".indexOf(""), "".lastIndexOf(""), "".includes(""), "".startsWith(""), "".endsWith(""), "".split("").length, "".split("😀").length, show("".padStart(2, "😀")), show("".repeat(5)), "".at(0) === undefined);
