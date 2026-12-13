// Test statSync: distinguish files from directories, read size and mtime, and find the largest file.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-26-"));

const sizes = [0, 1, 13, 4096, 70000];
for (let i = 0; i < sizes.length; i++) {
  fs.writeFileSync(path.join(root, "f" + i + ".bin"), "x".repeat(sizes[i]));
}
fs.mkdirSync(path.join(root, "dir"));
let biggest = "";
let biggestSize = -1;
for (const n of fs.readdirSync(root)) {
  const st = fs.statSync(path.join(root, n));
  console.log(n, st.isFile(), st.isDirectory(), st.isSymbolicLink(), st.isFile() ? st.size : -1);
  if (st.isFile() && st.size > biggestSize) {
    biggestSize = st.size;
    biggest = n;
  }
}
console.log("biggest " + biggest + " " + biggestSize);
const st = fs.statSync(path.join(root, "f2.bin"));
const later = path.join(root, "later.bin");
fs.writeFileSync(later, "y");
console.log(st.mtimeMs > 1600000000000, fs.statSync(later).mtimeMs >= st.mtimeMs, fs.statSync(later).mtimeMs - st.mtimeMs < 60000);
console.log(st.atimeMs > 0, st.ctimeMs > 0, st.birthtimeMs > 0, st.ctimeMs >= st.birthtimeMs - 1000);
console.log(st.nlink, st.uid === process.getuid!(), st.ino > 0, st.blksize > 0, st.mode > 0);
console.log(st.isFIFO(), st.isSocket(), st.isBlockDevice(), st.isCharacterDevice());
console.log(fs.statSync("/dev/null").isCharacterDevice(), fs.statSync("/").isDirectory());
fs.rmSync(root, { recursive: true });
