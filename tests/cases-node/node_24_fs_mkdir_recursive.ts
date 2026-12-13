// Test mkdirSync: the single-level and recursive ways of creating directories, and the recursive return value.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-24-"));

function show(p: string | undefined): string {
  return p === undefined ? "undefined" : path.relative(root, p);
}

fs.mkdirSync(path.join(root, "one"));
console.log(fs.statSync(path.join(root, "one")).isDirectory());
console.log(show(fs.mkdirSync(path.join(root, "a", "b", "c"), { recursive: true })));
console.log(show(fs.mkdirSync(path.join(root, "a", "b", "c"), { recursive: true })));
console.log(show(fs.mkdirSync(path.join(root, "a", "b", "c", "d", "e"), { recursive: true })));
console.log(show(fs.mkdirSync(path.join(root, "a", "x"), { recursive: true })));
console.log(show(fs.mkdirSync(root + "/t1//t2/", { recursive: true })));
fs.mkdirSync(path.join(root, "plain"), { recursive: false });
fs.mkdirSync(path.join(root, "private"), { mode: 0o700 });
console.log(fs.statSync(path.join(root, "private")).mode % 512 === 0o700);
const made = fs.mkdirSync(path.join(root, "deep/er/still"), { recursive: true, mode: 0o755 });
console.log(made === path.join(root, "deep"));
console.log(fs.readdirSync(root).join(" "));
console.log(fs.readdirSync(path.join(root, "a")).join(" "), fs.readdirSync(path.join(root, "a/b/c/d")).join(" "));
fs.rmSync(root, { recursive: true });
