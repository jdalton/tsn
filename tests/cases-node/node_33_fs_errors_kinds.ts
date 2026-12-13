// Test the other error kinds: already exists, not a directory, is a directory, directory not empty, handled by code.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-33-"));

const file = path.join(root, "file.txt");
const dir = path.join(root, "dir");
fs.writeFileSync(file, "content");
fs.mkdirSync(dir);
fs.writeFileSync(path.join(dir, "child"), "c");

function classify(e: unknown): string {
  const err = e as NodeJS.ErrnoException;
  if (err.code === "EEXIST") return "exists";
  if (err.code === "ENOTDIR") return "not-a-dir";
  if (err.code === "EISDIR") return "is-a-dir";
  if (err.code === "ENOTEMPTY") return "not-empty";
  if (err.code === "ENOENT") return "missing";
  return "other:" + (err.code ?? "none");
}

function run(label: string, kind: number): void {
  try {
    if (kind === 0) fs.mkdirSync(dir);
    if (kind === 1) fs.mkdirSync(file);
    if (kind === 2) fs.mkdirSync(file, { recursive: true });
    if (kind === 3) fs.mkdirSync(path.join(file, "below", "deeper"), { recursive: true });
    if (kind === 4) fs.readdirSync(file);
    if (kind === 5) fs.readFileSync(dir, "utf8");
    if (kind === 6) fs.writeFileSync(dir, "x");
    if (kind === 7) fs.unlinkSync(dir);
    if (kind === 8) fs.rmdirSync(dir);
    if (kind === 9) fs.statSync(path.join(file, "under"));
    if (kind === 10) fs.renameSync(file, dir);
    if (kind === 11) fs.copyFileSync(dir, path.join(root, "dircopy"));
    if (kind === 12) fs.writeFileSync(file, "again", { flag: "wx" });
    if (kind === 13) fs.rmSync(path.join(file, "under"));
    if (kind === 14) throw new Error("plain error");
    console.log(label + ": no error");
  } catch (e) {
    const msg = e instanceof Error ? e.message.split(root).join("<root>") : "?";
    console.log(label + ": " + classify(e) + " | " + msg);
  }
}

const labels = ["mkdir existing dir", "mkdir over file", "mkdir -p over file", "mkdir -p under file", "readdir file", "read dir", "write dir", "unlink dir",
  "rmdir non-empty", "stat under file", "rename file onto dir", "copy dir", "write wx existing", "rm under file", "plain"];
for (let k = 0; k < labels.length; k++) run(labels[k], k);
console.log(fs.existsSync(path.join(root, "dircopy")), fs.readFileSync(file, "utf8"));
fs.rmSync(root, { recursive: true });
