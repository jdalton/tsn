// Test expressions in template strings, nested templates, and multi-line concatenated output.
function formatRecord(id: number, name: string, score: number): string {
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : "C";
  return `#${id} ${name} score=${score} grade=${grade}`;
}

for (let i = 1; i <= 8; i++) {
  console.log(formatRecord(i, "user" + i, i * 11));
}

const a = 6;
const b = 7;
console.log(`sum=${a + b} product=${a * b} ratio=${a / b}`);
console.log(`nested ${`inner ${a + 1}`} outer`);

let table = "";
for (let i = 1; i <= 3; i++) {
  for (let j = 1; j <= 3; j++) {
    table += `${i}x${j}=${i * j} `;
  }
  table += "| ";
}
console.log("table", table);

const flags = [true, false, true];
for (let i = 0; i < flags.length; i++) {
  console.log(`${i}:${flags[i]}${flags[i] ? "!" : "."}`);
}
