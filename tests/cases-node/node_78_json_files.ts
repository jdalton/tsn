// Test saving JSON to a file and reading it back: write a config file, read and parse it into a typed object, modify and write again, catch the error when reading a bad file, and records stored per line.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

interface Server { host: string; port: number; tls: boolean }
interface Settings { name: string; servers: Server[]; retries: number; labels: Record<string, string>; comment?: string }

const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-78-"));
const file = path.join(root, "settings.json");

const initial: Settings = {
  name: "cluster-a",
  servers: [{ host: "10.0.0.1", port: 8080, tls: false }, { host: "10.0.0.2", port: 8443, tls: true }],
  retries: 3,
  labels: { env: "test", owner: "ops" },
};
fs.writeFileSync(file, JSON.stringify(initial, null, 2) + "\n");
const raw = fs.readFileSync(file, "utf8");
console.log(raw.length, raw.split("\n").length);
console.log(raw);

function load(p: string): Settings {
  return JSON.parse(fs.readFileSync(p, "utf8")) as Settings;
}

const s = load(file);
console.log(s.name, s.servers.length, s.servers[1].host + ":" + s.servers[1].port, s.retries, Object.keys(s.labels).join(","), s.comment === undefined);

s.retries += 1;
s.servers.push({ host: "10.0.0.3", port: 9000, tls: true });
s.labels["region"] = "eu";
s.comment = "edited";
fs.writeFileSync(file, JSON.stringify(s));
const again = load(file);
console.log(again.retries, again.servers.length, again.labels["region"], again.comment, fs.readFileSync(file, "utf8").length);
console.log(JSON.stringify(again) === JSON.stringify(s));

const bad = path.join(root, "bad.json");
fs.writeFileSync(bad, '{"name": "broken", "servers": [');
try {
  load(bad);
  console.log("not reached");
} catch (e) {
  console.log(e instanceof SyntaxError, (e as Error).message);
}
try {
  load(path.join(root, "missing.json"));
} catch (e) {
  console.log(e instanceof SyntaxError, e instanceof Error);
}

const log = path.join(root, "events.jsonl");
interface Event { seq: number; kind: string; ok: boolean }
for (let i = 0; i < 5; i++) {
  const ev: Event = { seq: i, kind: i % 2 === 0 ? "tick" : "tock", ok: i !== 3 };
  fs.appendFileSync(log, JSON.stringify(ev) + "\n");
}
fs.appendFileSync(log, "not json\n");
let okCount = 0;
let badLines = 0;
const kinds: string[] = [];
for (const line of fs.readFileSync(log, "utf8").split("\n")) {
  if (line === "") continue;
  try {
    const ev = JSON.parse(line) as Event;
    if (ev.ok) okCount++;
    kinds.push(ev.kind + ev.seq);
  } catch (e) {
    badLines++;
  }
}
console.log(okCount, badLines, kinds.join(" "));

const dyn = JSON.parse(fs.readFileSync(file, "utf8"));
dyn.servers[0].port = 1;
dyn.extra = [1, 2, 3];
fs.writeFileSync(file, JSON.stringify(dyn, null, "\t"));
console.log(fs.readFileSync(file, "utf8"));
fs.rmSync(root, { recursive: true });
console.log(fs.existsSync(root));
