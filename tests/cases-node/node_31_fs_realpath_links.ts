// Test realpathSync and symlinks: resolve links, . and .., and verify the result lands under the real directory.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-31-"));

const real = fs.realpathSync(root);
fs.mkdirSync(path.join(root, "releases", "v2"), { recursive: true });
fs.writeFileSync(path.join(root, "releases", "v2", "app.txt"), "v2");
fs.symlinkSync(path.join(root, "releases", "v2"), path.join(root, "current"));
fs.symlinkSync("releases/v2/app.txt", path.join(root, "app-link"));
fs.symlinkSync("current", path.join(root, "again"));

function rel(p: string): string {
  return path.relative(real, p);
}
console.log(rel(fs.realpathSync(path.join(root, "current"))));
console.log(rel(fs.realpathSync(path.join(root, "current", "app.txt"))));
console.log(rel(fs.realpathSync(path.join(root, "app-link"))));
console.log(rel(fs.realpathSync(path.join(root, "again", "app.txt"))));
console.log(rel(fs.realpathSync(root + "/releases/../releases/./v2//")));
console.log(fs.realpathSync(root) === real, fs.realpathSync("/") === "/", fs.realpathSync(".") === fs.realpathSync(process.cwd()));
console.log(fs.readFileSync(path.join(root, "again", "app.txt"), "utf8"));
console.log(fs.readlinkSync(path.join(root, "app-link")), fs.readlinkSync(path.join(root, "again")));
console.log(fs.lstatSync(path.join(root, "current")).isSymbolicLink(), fs.statSync(path.join(root, "current")).isSymbolicLink(), fs.statSync(path.join(root, "current")).isDirectory());
// A link pointing to a nonexistent location
fs.symlinkSync(path.join(root, "gone"), path.join(root, "dangling"));
console.log(fs.existsSync(path.join(root, "dangling")), fs.lstatSync(path.join(root, "dangling")).isSymbolicLink());
try {
  fs.realpathSync(path.join(root, "dangling"));
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.code, err.syscall, err.path === path.join(real, "dangling") || err.path === path.join(root, "dangling"));
}
try {
  fs.realpathSync(path.join(root, "missing", "deeper"));
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.code, err.syscall, path.basename(err.path ?? ""));
}
fs.rmSync(path.join(root, "current"));
console.log(fs.existsSync(path.join(root, "releases", "v2", "app.txt")));
fs.rmSync(root, { recursive: true });
