// Test copyFileSync: back up a file, and with COPYFILE_EXCL do not overwrite an existing backup.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-30-"));

const src = path.join(root, "data.txt");
fs.writeFileSync(src, "version one\n");
const bak = path.join(root, "data.bak");
fs.copyFileSync(src, bak);
console.log(fs.readFileSync(bak, "utf8") === fs.readFileSync(src, "utf8"), fs.statSync(bak).size);
fs.writeFileSync(src, "version two, longer than before\n");
let refused = false;
try {
  fs.copyFileSync(src, bak, fs.constants.COPYFILE_EXCL);
} catch (e) {
  refused = true;
  const err = e as NodeJS.ErrnoException;
  console.log(err.code, err.syscall, err.path === src, err.errno);
}
console.log(refused, fs.readFileSync(bak, "utf8").trim());
fs.copyFileSync(src, bak);
console.log(fs.readFileSync(bak, "utf8").trim());
fs.copyFileSync(src, path.join(root, "fresh.bak"), fs.constants.COPYFILE_EXCL);
fs.chmodSync(src, 0o600);
fs.copyFileSync(src, path.join(root, "private.bak"));
console.log(fs.statSync(path.join(root, "private.bak")).mode % 512 === 0o600);
fs.copyFileSync(src, src);
console.log(fs.readFileSync(src, "utf8").trim(), fs.readdirSync(root).join(","));
fs.rmSync(root, { recursive: true });
