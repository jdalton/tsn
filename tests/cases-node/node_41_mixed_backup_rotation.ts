// Integration test: backup rotation. Keep the 3 most recent backups and delete older ones (path + fs + os together).
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-41-"));

const KEEP = 3;
const data = path.join(root, "data.db");
const backups = path.join(root, "backups");
fs.mkdirSync(backups);

function backupName(n: number): string {
  return "data-" + String(n).padStart(4, "0") + ".bak";
}

function rotate(): string[] {
  const all = fs.readdirSync(backups).filter((n) => n.startsWith("data-") && path.extname(n) === ".bak");
  const removed: string[] = [];
  while (all.length > KEEP) {
    const oldest = all.shift();
    if (oldest === undefined) break;
    fs.unlinkSync(path.join(backups, oldest));
    removed.push(oldest);
  }
  return removed;
}

for (let gen = 1; gen <= 6; gen++) {
  fs.writeFileSync(data, "generation " + gen + os.EOL);
  fs.copyFileSync(data, path.join(backups, backupName(gen)));
  const removed = rotate();
  console.log("gen " + gen + ": kept " + fs.readdirSync(backups).length + (removed.length > 0 ? ", removed " + removed.join(",") : ""));
}
const left = fs.readdirSync(backups);
console.log(left.join(" "));
const newest = path.join(backups, left[left.length - 1]);
console.log(fs.readFileSync(newest, "utf8").trim(), fs.readFileSync(newest, "utf8") === fs.readFileSync(data, "utf8"));
console.log(path.relative(root, newest), path.parse(newest).name);
fs.rmSync(root, { recursive: true });
console.log(fs.existsSync(backups));
