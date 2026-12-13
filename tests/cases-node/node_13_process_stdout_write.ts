// Test process.stdout.write: output a progress bar and a table without newlines, keeping order intact when interleaved with console.log.
function bar(done: number, total: number): string {
  let s = "[";
  for (let i = 0; i < total; i++) s += i < done ? "#" : ".";
  return s + "]";
}

for (let step = 0; step <= 4; step++) {
  process.stdout.write(bar(step * 2, 8));
  process.stdout.write(" " + step * 25 + "%\n");
}
console.log("table:");
const rows = [
  ["name", "qty"],
  ["apple", "3"],
  ["kiwi", "12"],
];
for (const r of rows) {
  for (let i = 0; i < r.length; i++) {
    if (i > 0) process.stdout.write(" | ");
    process.stdout.write(r[i].padEnd(6));
  }
  process.stdout.write("\n");
}
const ok = process.stdout.write("");
console.log(ok);
process.stderr.write("this goes to stderr and is not compared\n");
console.log(process.stdout.write("last line\n"));
