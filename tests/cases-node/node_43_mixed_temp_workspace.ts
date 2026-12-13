// Integration test: a temporary workspace created by mkdtempSync. Two calls produce different directories, both starting with the given prefix.
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const prefix = path.join(os.tmpdir(), "tsn-node-43-");
const a = fs.mkdtempSync(prefix);
const b = fs.mkdtempSync(prefix);
console.log(a !== b, a.startsWith(prefix), b.startsWith(prefix), a.length === prefix.length + 6, b.length === a.length);
console.log(fs.statSync(a).isDirectory(), fs.readdirSync(a).length, path.dirname(a) === os.tmpdir());
console.log(fs.statSync(a).mode % 512 === 0o700);

function withWorkspace(label: string, files: number): number {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-43-" + label + "-"));
  let bytes = 0;
  for (let i = 0; i < files; i++) {
    const f = path.join(dir, "part-" + i);
    fs.writeFileSync(f, label.repeat(i + 1));
    bytes += fs.statSync(f).size;
  }
  fs.rmSync(dir, { recursive: true });
  return fs.existsSync(dir) ? -1 : bytes;
}
console.log(withWorkspace("ab", 4), withWorkspace("xyz", 3), withWorkspace("q", 0));
fs.rmSync(a, { recursive: true });
fs.rmSync(b, { recursive: true });
console.log(fs.existsSync(a), fs.existsSync(b));
