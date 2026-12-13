// Test rmSync's recursive: build a multi-level directory tree, delete the whole thing, and verify it is fully removed.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-28-"));

function build(dir: string, depth: number, width: number): number {
  let count = 0;
  for (let i = 0; i < width; i++) {
    fs.writeFileSync(path.join(dir, "file" + i + ".txt"), "d" + depth + "i" + i);
    count++;
  }
  if (depth > 0) {
    for (let i = 0; i < 2; i++) {
      const sub = path.join(dir, "sub" + i);
      fs.mkdirSync(sub);
      count += 1 + build(sub, depth - 1, width);
    }
  }
  return count;
}

function countAll(dir: string): number {
  let n = 0;
  for (const name of fs.readdirSync(dir)) {
    n++;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) n += countAll(full);
  }
  return n;
}

const tree = path.join(root, "tree");
fs.mkdirSync(tree);
const made = build(tree, 3, 2);
console.log(made, countAll(tree));
fs.rmSync(path.join(tree, "sub0"), { recursive: true });
console.log(countAll(tree), fs.existsSync(path.join(tree, "sub0")), fs.existsSync(path.join(tree, "sub1")));
fs.rmSync(path.join(tree, "file0.txt"), { recursive: true });
console.log(countAll(tree));
// A segment in the middle of the path is a regular file: with force, treat it as "was never there"
fs.rmSync(path.join(tree, "file1.txt", "below"), { recursive: true, force: true });
console.log(fs.existsSync(path.join(tree, "file1.txt")));
// A symlink pointing to a directory: delete only the link, not the directory it points to
fs.symlinkSync(path.join(tree, "sub1"), path.join(root, "link"));
fs.rmSync(path.join(root, "link"), { recursive: true });
console.log(fs.existsSync(path.join(root, "link")), fs.existsSync(path.join(tree, "sub1", "file0.txt")));
fs.rmSync(tree, { recursive: true, force: true });
fs.rmSync(tree, { recursive: true, force: true });
console.log(fs.existsSync(tree), fs.readdirSync(root).length);
fs.rmSync(root, { recursive: true, force: true });
console.log(fs.existsSync(root));
