// Test readdirSync: list directory contents (Node returns them in byte order on Linux), filtered by extension.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-25-"));

const names = ["b.txt", "a.txt", "C.txt", "10.log", "9.log", "_under", ".hidden", "Z", "z", "sub"];
for (const n of names) {
  if (n === "sub") fs.mkdirSync(path.join(root, n));
  else fs.writeFileSync(path.join(root, n), n);
}
fs.writeFileSync(path.join(root, "sub", "inner.txt"), "x");
const all = fs.readdirSync(root);
console.log(all.length);
console.log(all.join(","));
const txt = all.filter((n) => path.extname(n) === ".txt");
console.log(txt.join(","), txt.length);
console.log(fs.readdirSync(path.join(root, "sub")).join(","));
fs.mkdirSync(path.join(root, "empty"));
console.log(fs.readdirSync(path.join(root, "empty")).length);
console.log(fs.readdirSync(root, "utf8").length === all.length + 1);
let total = 0;
for (const n of fs.readdirSync(root)) {
  const st = fs.statSync(path.join(root, n));
  if (st.isFile()) total += st.size;
}
console.log("file bytes " + total);
fs.rmSync(root, { recursive: true });
