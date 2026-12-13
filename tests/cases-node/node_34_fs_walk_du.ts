// Test recursively walking a directory tree: readdirSync plus statSync, list the relative path of every file and sum the sizes (a small du).
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-34-"));

interface Entry {
  rel: string;
  size: number;
}

function walk(dir: string, base: string, out: Entry[]): number {
  let total = 0;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      total += walk(full, base, out);
    } else {
      out.push({ rel: path.relative(base, full), size: st.size });
      total += st.size;
    }
  }
  return total;
}

const layout = ["src/main.ts", "src/lib/util.ts", "src/lib/deep/nested/x.ts", "docs/readme.md", "package.json", "src/lib/empty.ts"];
for (let i = 0; i < layout.length; i++) {
  const full = path.join(root, layout[i]);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, layout[i].endsWith("empty.ts") ? "" : "// " + layout[i] + "\n" + "x".repeat(i * 10));
}
fs.mkdirSync(path.join(root, "build", "tmp"), { recursive: true });
const entries: Entry[] = [];
const total = walk(root, root, entries);
for (const e of entries) console.log(e.rel.padEnd(28) + String(e.size).padStart(5));
console.log("files " + entries.length + " bytes " + total);
const byExt = new Map<string, number>();
for (const e of entries) byExt.set(path.extname(e.rel), (byExt.get(path.extname(e.rel)) ?? 0) + e.size);
for (const [ext, size] of byExt) console.log(ext, size);
fs.rmSync(root, { recursive: true });
