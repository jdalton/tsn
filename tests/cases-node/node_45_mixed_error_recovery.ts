// Integration test: recovery after errors. Read a batch of files, record the missing ones and replace them with default content, then produce a report and clean up.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-45-"));

interface Loaded {
  name: string;
  text: string;
  fromDefault: boolean;
}

function loadOrDefault(dir: string, name: string): Loaded {
  try {
    return { name: name, text: fs.readFileSync(path.join(dir, name), "utf8"), fromDefault: false };
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    if (err.code !== "ENOENT" && err.code !== "EISDIR") throw e;
    return { name: name, text: "default(" + (err.code ?? "?") + ")", fromDefault: true };
  }
}

fs.writeFileSync(path.join(root, "a.conf"), "alpha");
fs.writeFileSync(path.join(root, "c.conf"), "gamma");
fs.mkdirSync(path.join(root, "d.conf"));
const loaded: Loaded[] = [];
for (const n of ["a.conf", "b.conf", "c.conf", "d.conf", "e.conf"]) loaded.push(loadOrDefault(root, n));
let defaults = 0;
for (const l of loaded) {
  if (l.fromDefault) defaults++;
  console.log(l.name, l.text, l.fromDefault);
}
console.log("defaults used " + defaults);
let rethrown = "";
try {
  loadOrDefault(path.join(root, "a.conf"), "x");
} catch (e) {
  if (e instanceof Error) rethrown = e.message.split(root).join("<root>");
}
console.log(rethrown);
let cleanupErrors = 0;
for (const n of ["a.conf", "b.conf", "c.conf"]) {
  try {
    fs.unlinkSync(path.join(root, n));
  } catch (e) {
    cleanupErrors++;
  }
}
console.log(cleanupErrors, fs.readdirSync(root).join(","));
fs.rmSync(root, { recursive: true });
