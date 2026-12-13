// Test extname and basename together with Map: group files by extension and count them.
import * as path from "path";

const listing = [
  "src/index.ts", "src/app.tsx", "src/style.css", "README.md", "docs/guide.md", "LICENSE",
  "build/out.min.js", "build/out.min.js.map", ".eslintrc", "scripts/run.sh", "a.b/c", "weird.", "x/.y.z",
];
const buckets = new Map<string, string[]>();
for (const f of listing) {
  const ext = path.extname(f);
  const key = ext.length > 0 ? ext : "(none)";
  let arr = buckets.get(key);
  if (arr === undefined) {
    arr = [];
    buckets.set(key, arr);
  }
  arr.push(path.basename(f, ext));
}
for (const [ext, names] of buckets) {
  console.log(ext + " x" + names.length + ": " + names.join(","));
}
console.log(buckets.size);
