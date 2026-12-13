// Test writeFileSync / readFileSync: write several text files, read them back, and verify content and length.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-21-"));

const notes = ["first line\nsecond line\n", "", "no trailing newline", "tabs\tand \"quotes\"\n", "多字节：中文和 emoji 🙂\n"];
let bytes = 0;
for (let i = 0; i < notes.length; i++) {
  const file = path.join(root, "note-" + i + ".txt");
  fs.writeFileSync(file, notes[i]);
  const back = fs.readFileSync(file, "utf8");
  bytes += fs.statSync(file).size;
  console.log(i, back === notes[i], back.split("\n").length);
}
console.log("bytes on disk " + bytes);
// Overwrite: the new content is shorter and the old content must not leave a tail
const f = path.join(root, "overwrite.txt");
fs.writeFileSync(f, "a long first version of the file");
fs.writeFileSync(f, "short");
console.log(fs.readFileSync(f, "utf8"), fs.statSync(f).size);
fs.writeFileSync(f, "with encoding arg", "utf8");
console.log(fs.readFileSync(f, { encoding: "utf8" }));
fs.writeFileSync(f, "with options", { encoding: "utf-8" });
console.log(fs.readFileSync(f, "utf-8"));
fs.rmSync(root, { recursive: true, force: true });
console.log(fs.existsSync(root));
