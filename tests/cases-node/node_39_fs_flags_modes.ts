// Test writeFileSync's flag and mode options: append, create only when absent, specify permissions, plus chmodSync / accessSync.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-39-"));

const f = path.join(root, "journal.txt");
fs.writeFileSync(f, "one\n", { flag: "w" });
fs.writeFileSync(f, "two\n", { flag: "a" });
fs.writeFileSync(f, "three\n", { flag: "a", encoding: "utf8" });
console.log(fs.readFileSync(f, "utf8").split("\n").join("|"));
console.log(fs.readFileSync(f, { encoding: "utf8", flag: "r" }).length);

function createOnce(p: string, content: string): boolean {
  try {
    fs.writeFileSync(p, content, { flag: "wx" });
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw e;
  }
}
const lock = path.join(root, "app.lock");
console.log(createOnce(lock, "pid 1"), createOnce(lock, "pid 2"), fs.readFileSync(lock, "utf8"));

const secret = path.join(root, "secret.key");
fs.writeFileSync(secret, "k", { mode: 0o600 });
console.log(fs.statSync(secret).mode % 512 === 0o600);
fs.chmodSync(secret, 0o444);
console.log(fs.statSync(secret).mode % 512 === 0o444);
fs.accessSync(secret);
fs.accessSync(secret, fs.constants.R_OK);
let writable = true;
try {
  fs.accessSync(secret, fs.constants.W_OK);
} catch (e) {
  writable = process.getuid!() === 0;
  if (!writable) console.log((e as NodeJS.ErrnoException).code, (e as NodeJS.ErrnoException).syscall);
}
if (writable) console.log("EACCES access");
console.log(fs.constants.F_OK, fs.constants.R_OK, fs.constants.W_OK, fs.constants.X_OK, fs.constants.COPYFILE_EXCL);
fs.appendFileSync(f, "four\n", { mode: 0o644, flag: "a" });
console.log(fs.readFileSync(f, "utf8").trim().split("\n").length);
fs.rmSync(root, { recursive: true, force: true });
