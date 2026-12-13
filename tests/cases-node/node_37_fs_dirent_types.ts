// Test readdirSync's withFileTypes: without stat-ing each entry, group the directory contents directly by type.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-37-"));

fs.writeFileSync(path.join(root, "a.txt"), "a");
fs.writeFileSync(path.join(root, "b.md"), "b");
fs.mkdirSync(path.join(root, "pkg"));
fs.mkdirSync(path.join(root, "node_modules"));
fs.symlinkSync("a.txt", path.join(root, "link-to-a"));
fs.symlinkSync("pkg", path.join(root, "link-to-pkg"));

const files: string[] = [];
const dirs: string[] = [];
const links: string[] = [];
for (const d of fs.readdirSync(root, { withFileTypes: true })) {
  if (d.isFile()) files.push(d.name);
  else if (d.isDirectory()) dirs.push(d.name);
  else if (d.isSymbolicLink()) links.push(d.name);
  console.log(d.name, d.isFile(), d.isDirectory(), d.isSymbolicLink(), d.parentPath === root, d.isFIFO(), d.isSocket());
}
console.log("files: " + files.join(","));
console.log("dirs: " + dirs.join(","));
console.log("links: " + links.join(","));
const names = fs.readdirSync(root);
console.log(names.length === files.length + dirs.length + links.length);
console.log(fs.readdirSync(path.join(root, "pkg"), { withFileTypes: true }).length);
fs.rmSync(root, { recursive: true });
