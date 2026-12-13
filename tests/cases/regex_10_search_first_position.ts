// Test s.search: find the position of the first digit, the first uppercase letter, and the first non-whitespace character in each line.
const lines: string[] = ["  indent 4 spaces", "TODO: fix 2 bugs", "nothing", "", "    ", "x9"];

for (const line of lines) {
  const digit = line.search(/\d/);
  const upper = line.search(/[A-Z]/);
  const text = line.search(/\S/);
  console.log(`digit=${digit} upper=${upper} text=${text}`);
}

// search is unaffected by lastIndex and does not modify it.
const re = /o/g;
re.lastIndex = 5;
console.log("foo boo".search(re), re.lastIndex);

// A regex with y: only tries at the beginning.
console.log("abc".search(/b/y), "abc".search(/a/y));

function indentOf(line: string): number {
  const k = line.search(/\S/);
  return k < 0 ? line.length : k;
}
const code = ["function f() {", "  if (x) {", "      return 1;", "  }", "}"];
console.log(code.map((l) => indentOf(l)).join(","));
