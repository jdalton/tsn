// Test storing config in a file: write key=value pairs as an ini file, read it back, parse, modify, and write it again.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-35-"));

function parseIni(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.length === 0 || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    out.set(line.slice(0, eq).trim(), line.slice(eq + 1).trim());
  }
  return out;
}

function formatIni(cfg: Map<string, string>): string {
  let s = "# generated\n";
  for (const [k, v] of cfg) s += k + " = " + v + "\n";
  return s;
}

const file = path.join(root, "settings.ini");
if (!fs.existsSync(file)) {
  fs.writeFileSync(file, "# defaults\nname = demo\nretries=3\n\n  color = blue  \nbroken line\n");
}
const cfg = parseIni(fs.readFileSync(file, "utf8"));
console.log(cfg.size, cfg.get("name"), cfg.get("retries"), cfg.get("color"), cfg.has("broken line"));
cfg.set("retries", String(Number(cfg.get("retries") ?? "0") + 1));
cfg.set("updated", "yes");
cfg.delete("color");
fs.writeFileSync(file, formatIni(cfg));
const text = fs.readFileSync(file, "utf8");
console.log(text.split("\n").length, text.length);
process.stdout.write(text);
const again = parseIni(text);
console.log(again.size, again.get("retries"), again.get("updated"), again.get("color") === undefined);
fs.rmSync(root, { recursive: true });
