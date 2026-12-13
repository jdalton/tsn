// Test existsSync: check whether a batch of files and directories exist, and decide by the result whether to generate a default file.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-23-"));

const wanted = ["config.ini", "data", "data/cache.bin", "README", "logs/today.log"];
fs.writeFileSync(path.join(root, "README"), "hi");
fs.mkdirSync(path.join(root, "data"));
let created = 0;
for (const w of wanted) {
  const full = path.join(root, w);
  const before = fs.existsSync(full);
  if (!before) {
    const dir = path.dirname(full);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    if (path.extname(w) !== "" ) fs.writeFileSync(full, "default for " + w);
    else fs.mkdirSync(full);
    created++;
  }
  console.log(w, before, fs.existsSync(full));
}
console.log("created " + created);
console.log(fs.existsSync(root), fs.existsSync(path.join(root, "nope")), fs.existsSync(""), fs.existsSync(path.join(root, "README", "inside")));
console.log(fs.existsSync(root + "/"), fs.existsSync(root + "/./data/../README"));
fs.rmSync(root, { recursive: true });
console.log(fs.existsSync(root));
