// Tests string comparison: use <, >, and === to sort and deduplicate names and to compare version numbers.
const names: string[] = [
  "delta",
  "alpha",
  "Charlie",
  "bravo",
  "alpha",
  "echo",
  "Delta",
  "charlie",
  "foxtrot",
  "bravo",
];

function sortNames(input: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < input.length; i++) {
    out.push(input[i]);
  }
  for (let i = 1; i < out.length; i++) {
    const cur = out[i];
    let j = i - 1;
    while (j >= 0 && out[j] > cur) {
      out[j + 1] = out[j];
      j--;
    }
    out[j + 1] = cur;
  }
  return out;
}

const sorted = sortNames(names);
const unique: string[] = [];
let duplicates = 0;
for (let i = 0; i < sorted.length; i++) {
  if (unique.length === 0 || unique[unique.length - 1] !== sorted[i]) {
    unique.push(sorted[i]);
  } else {
    duplicates++;
  }
}
let inversions = 0;
for (let i = 0; i < names.length; i++) {
  for (let j = i + 1; j < names.length; j++) {
    if (names[i] > names[j]) {
      inversions++;
    }
  }
}
const versions: string[] = ["1.9.7", "1.10.2", "1.10.10", "2.0.0"];
const comparisons: string[] = [];
for (let i = 0; i < versions.length - 1; i++) {
  const a = versions[i];
  const b = versions[i + 1];
  comparisons.push(a + (a < b ? "<" : a > b ? ">" : "=") + b);
}
function compareCase(): boolean {
  const a: string = "Delta";
  const b: string = "delta";
  return a === b;
}

console.log("sorted", sorted.join(","));
console.log("unique", unique.join(","), "dups", duplicates, "inversions", inversions);
console.log("versions", comparisons.join(" "));
console.log("equal", "alpha" === "alpha", "case", compareCase(), "lt", "apple" < "banana");
console.log("prefix", "app" < "apple", "empty", "" < "a", "num", "10" < "9");
