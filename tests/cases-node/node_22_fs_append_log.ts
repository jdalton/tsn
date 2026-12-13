// Test appendFileSync: append entries to a log file one by one, then read it back and count entries per level.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-22-"));

const log = path.join(root, "app.log");
const levels = ["info", "warn", "error"];
for (let i = 0; i < 12; i++) {
  const level = levels[(i * 7) % 3];
  fs.appendFileSync(log, level + " event " + i + "\n");
}
fs.appendFileSync(log, "info done\n", "utf8");
fs.appendFileSync(log, "", { encoding: "utf8" });
const lines = fs.readFileSync(log, "utf8").split("\n").filter((l) => l.length > 0);
console.log(lines.length);
const counts = new Map<string, number>();
for (const l of lines) {
  const level = l.split(" ")[0];
  counts.set(level, (counts.get(level) ?? 0) + 1);
}
for (const level of levels) console.log(level, counts.get(level) ?? 0);
console.log(lines[0], "|", lines[lines.length - 1]);
// Appending to a file that does not exist yet: it is created
const fresh = path.join(root, "fresh.log");
console.log(fs.existsSync(fresh));
fs.appendFileSync(fresh, "created by append");
console.log(fs.existsSync(fresh), fs.readFileSync(fresh, "utf8"));
fs.rmSync(root, { recursive: true });
