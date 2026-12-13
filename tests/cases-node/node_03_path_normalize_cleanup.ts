// Tests path.normalize: clean up various irregular paths from user input.
import path from "node:path";

const inputs = [
  "/foo/bar//baz/asdf/quux/..",
  "a/./b/../c",
  "./a",
  "../a/../../b",
  "/../a",
  "a/b/../../..",
  "a//b//c//",
  "/",
  "//",
  "///a",
  "",
  ".",
  "./",
  "..",
  "../",
  "a/..",
  "a/../",
  "/a/..",
  "/a/../",
  "a/b/c/../../../d/",
  ".../a",
  "a/.../b",
  "a/..b/c",
  "a/b../c",
  "./..",
  "/./.",
];
let changed = 0;
for (const p of inputs) {
  const n = path.normalize(p);
  if (n !== p) changed++;
  console.log(p.length + " <" + p + "> -> <" + n + ">");
}
console.log("changed " + changed);
