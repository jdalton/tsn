// Test renameSync: write a temporary file then rename it to the final file (the common atomic-replace pattern), and move a file into a subdirectory.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-29-"));

function saveAtomically(file: string, content: string): void {
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, file);
}

const target = path.join(root, "state.json");
saveAtomically(target, "{\"v\":1}");
saveAtomically(target, "{\"v\":2,\"more\":true}");
console.log(fs.readFileSync(target, "utf8"), fs.existsSync(target + ".tmp"));
console.log(fs.readdirSync(root).join(","));
fs.mkdirSync(path.join(root, "archive"));
for (let i = 0; i < 3; i++) {
  const f = path.join(root, "log" + i + ".txt");
  fs.writeFileSync(f, "log " + i);
  fs.renameSync(f, path.join(root, "archive", "old-" + i + ".txt"));
}
console.log(fs.readdirSync(root).join(","), fs.readdirSync(path.join(root, "archive")).join(","));
fs.renameSync(path.join(root, "archive"), path.join(root, "attic"));
console.log(fs.existsSync(path.join(root, "archive")), fs.readFileSync(path.join(root, "attic", "old-1.txt"), "utf8"));
fs.rmSync(root, { recursive: true });
