// Test unlinkSync and rmSync: clean up expired temporary files and keep the rest.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-27-"));

for (let i = 0; i < 8; i++) {
  fs.writeFileSync(path.join(root, (i % 3 === 0 ? "tmp-" : "keep-") + i + ".dat"), "v" + i);
}
console.log(fs.readdirSync(root).join(" "));
let removed = 0;
for (const n of fs.readdirSync(root)) {
  if (n.startsWith("tmp-")) {
    if (removed % 2 === 0) fs.unlinkSync(path.join(root, n));
    else fs.rmSync(path.join(root, n));
    removed++;
  }
}
console.log("removed " + removed);
console.log(fs.readdirSync(root).join(" "));
// force: files that were not there in the first place are not an error
fs.rmSync(path.join(root, "never-existed"), { force: true });
fs.rmSync(path.join(root, "keep-1.dat"), { force: true });
fs.rmSync(path.join(root, "keep-2.dat"), {});
console.log(fs.readdirSync(root).join(" "));
fs.mkdirSync(path.join(root, "emptydir"));
fs.rmdirSync(path.join(root, "emptydir"));
console.log(fs.existsSync(path.join(root, "emptydir")));
fs.rmSync(root, { recursive: true });
console.log(fs.existsSync(root));
