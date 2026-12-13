// Integration test: all using by-name imports (with the node: prefix), doing a round of create directory, write, read, list, delete.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, appendFileSync, renameSync } from "node:fs";
import { join, basename, extname, sep } from "node:path";
import { tmpdir, EOL } from "node:os";

const root = mkdtempSync(join(tmpdir(), "tsn-node-42-"));
const inbox = join(root, "inbox");
const done = join(root, "done");
mkdirSync(inbox);
mkdirSync(done);
const jobs = ["resize.job", "upload.job", "notes.txt", "email.job"];
for (const j of jobs) writeFileSync(join(inbox, j), "payload of " + j + EOL);
let processed = 0;
for (const name of readdirSync(inbox)) {
  if (extname(name) !== ".job") continue;
  const src = join(inbox, name);
  const text = readFileSync(src, "utf8");
  appendFileSync(join(root, "journal.log"), basename(name, ".job") + ":" + text.length + EOL);
  renameSync(src, join(done, name));
  processed++;
}
console.log(processed, readdirSync(inbox).join(","), readdirSync(done).join(","));
console.log(readFileSync(join(root, "journal.log"), "utf8").split(EOL).filter((l) => l.length > 0).join(" "));
console.log(statSync(done).isDirectory(), statSync(join(done, "email.job")).size, sep);
rmSync(root, { recursive: true, force: true });
console.log(existsSync(root));
