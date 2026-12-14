import { readFileSync } from "node:fs";
import { moduleEdges } from "./module-graph.ts";
import { OsFs } from "./resolve.ts";
import { readSnapshot } from "./snapshot.ts";

const [, , input, nodeLib] = process.argv;
if (!input || !nodeLib || process.argv.length !== 4) {
  console.error("usage: graph <snapshot.bin> <lib/node directory>");
  process.exit(2);
}
const fs = new OsFs();
const snapshot = readSnapshot(readFileSync(input));
for (const edge of moduleEdges(snapshot, fs, fs.real(nodeLib))) {
  console.log(JSON.stringify(edge));
}
