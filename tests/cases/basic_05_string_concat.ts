// Test string concatenation and += accumulation, building a long string in a loop and checking its length.
function buildWord(seed: string, count: number): string {
  let word = "";
  for (let i = 0; i < count; i++) {
    word += seed.charAt(i % seed.length);
  }
  return word;
}

const long = buildWord("tsn", 100);
console.log("len", long.length, "head", long.slice(0, 20));
console.log("tail", long.slice(-10));

let csv = "";
for (let i = 0; i < 10; i++) {
  if (i > 0) {
    csv += ",";
  }
  csv += String(i * i);
}
console.log("csv", csv);

const parts = ["alpha", "beta", "gamma"];
let sentence = "";
for (const p of parts) {
  sentence = sentence + p + " ";
}
console.log("sentence", sentence.trim(), sentence.length);

let repeated = "";
for (let i = 0; i < 5; i++) {
  repeated = repeated + "ab";
}
repeated = repeated + "c";
console.log("repeated", repeated, repeated.length);
