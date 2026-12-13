// Deterministic input generator for the systems workloads (same bytes on every machine).
//   node gen.ts <outdir>   writes data.json (~26 MB), log.txt (~20 MB), blob.txt (~64 MB), blob.bin (64 MiB)
import { writeFileSync } from "node:fs";

const out = process.argv[2] ?? ".";
let seed = 12345;
function rnd(): number { seed = (seed * 1103515245 + 12345) % 2147483648; return seed; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "ünïcödé", "日本語", "emoji😀"];

const items: unknown[] = [];
for (let i = 0; i < 200000; i++) {
  const tags: string[] = [];
  const nt = rnd() % 5;
  for (let j = 0; j < nt; j++) tags.push(words[rnd() % words.length]);
  items.push({ id: i, name: "item-" + i + "-" + words[rnd() % words.length], tags, price: (rnd() % 100000) / 100,
    active: rnd() % 3 !== 0, meta: { score: rnd() % 1000, group: "g" + (rnd() % 50) } });
}
writeFileSync(out + "/data.json", JSON.stringify(items));

const levels = ["INFO", "WARN", "ERROR", "DEBUG", "TRACE"];
const lines: string[] = [];
for (let i = 0; i < 180000; i++) {
  const t = 1700000000 + i * 7;
  const d = new Date(t * 1000).toISOString().slice(0, 19);
  const ip = (rnd() % 256) + "." + (rnd() % 256) + "." + (rnd() % 256) + "." + (rnd() % 256);
  const user = words[rnd() % 12] + (rnd() % 1000) + "@example" + (rnd() % 10) + ".com";
  const msg = rnd() % 4 === 0 ? "login from " + ip + " user " + user + " took " + (rnd() % 5000) + "ms"
    : "request " + (rnd() % 100000) + " path /api/v" + (rnd() % 3) + "/items/" + (rnd() % 99999) + " status " + (200 + rnd() % 300);
  lines.push(d + " [" + levels[rnd() % 5] + "] svc-" + (rnd() % 20) + " " + msg);
  if (rnd() % 50 === 0) lines.push("garbage line without a timestamp " + i);
}
writeFileSync(out + "/log.txt", lines.join("\n") + "\n");

const chunk: string[] = [];
for (let i = 0; i < 20000; i++) chunk.push(words[rnd() % words.length] + " " + rnd());
const block = chunk.join("\n") + "\n";
let txt = "";
while (txt.length < 64000000) txt += block;
writeFileSync(out + "/blob.txt", txt);

const bin = new Uint8Array(64 * 1024 * 1024);
for (let i = 0; i < bin.length; i++) bin[i] = rnd() & 255;
writeFileSync(out + "/blob.bin", bin);
