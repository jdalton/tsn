// Test control character escapes (\x1b, \u001b): strip ANSI color sequences from terminal output and count which color codes were used.
const ESC = "\x1b";
const out = [
  ESC + "[32mPASS" + ESC + "[0m tests/unit/a.test.ts",
  ESC + "[1;31mFAIL" + ESC + "[0m tests/unit/b.test.ts " + ESC + "[2m(12 ms)" + ESC + "[22m",
  "plain line without colors",
  ESC + "[38;5;208mwarning" + ESC + "[39m: deprecated " + ESC + "[4mAPI" + ESC + "[24m",
].join("\n");

const ansi = /\x1b\[[0-9;]*m/g;
const clean = out.replace(ansi, "");
console.log(clean);
console.log(out.length, clean.length, out.length - clean.length);

const codes = new Map<string, number>();
for (const m of out.matchAll(/\u001b\[([0-9;]*)m/g)) {
  for (const code of m[1].split(";")) {
    codes.set(code, (codes.get(code) ?? 0) + 1);
  }
}
const keys = [...codes.keys()].sort((a, b) => Number(a) - Number(b));
console.log(keys.map((k) => `${k}x${codes.get(k)}`).join(" "));

// The visible width of each line.
for (const line of out.split(/\r?\n/)) {
  console.log(line.replace(ansi, "").length, ansi.test(line), ansi.lastIndex > 0);
  ansi.lastIndex = 0;
}
console.log(/[\x00-\x1f]/.test(clean.replace(/\n/g, "")), /\t/.test("a\tb"), "a\tb\tc".split(/\t/).length);
