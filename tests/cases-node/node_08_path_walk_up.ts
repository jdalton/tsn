// Test repeated use of dirname: walk up from a file to the root directory, listing each level (this is how config files are usually located).
import { dirname, join, basename } from "path";

function ancestors(start: string): string[] {
  const out: string[] = [];
  let cur = start;
  for (;;) {
    const parent = dirname(cur);
    if (parent === cur) break;
    out.push(parent);
    cur = parent;
  }
  return out;
}

const chain = ancestors("/home/dev/project/packages/core/src/index.ts");
console.log(chain.length);
for (const dir of chain) {
  console.log(join(dir, "package.json") + " (" + (basename(dir) || "<root>") + ")");
}
const rel = ancestors("a/b/c");
console.log(rel.join(" | "));
console.log(ancestors("/").length, ancestors(".").length, ancestors("x").length);
