// Tests path simplification: . and .. are removed during parsing, .. past the root is dropped, and %2e also counts as a dot.
const cases = [
  "http://h/a/b/c/./d",
  "http://h/a/b/c/../d",
  "http://h/a/b/c/../../d",
  "http://h/a/b/../../../../d",
  "http://h/a/./b/./c/.",
  "http://h/a/b/c/..",
  "http://h/a/b/c/../",
  "http://h/..",
  "http://h/./",
  "http://h/a//b///c",
  "http://h/a/%2e/b",
  "http://h/a/%2E%2e/b",
  "http://h/a/.%2e/b",
  "http://h/a/..b/c",
  "http://h/a/.../c",
  "http://h/a/b/..?x=../y#../z",
];
for (const s of cases) console.log(s, "->", new URL(s).pathname);

// How many segments the path has.
function depth(address: string): number {
  const parts = new URL(address).pathname.split("/");
  let n = 0;
  for (const p of parts) if (p !== "") n++;
  return n;
}
console.log(depth("http://h/a/b/c"), depth("http://h/a/b/../c"), depth("http://h/"), depth("http://h/a/./././b/"));
