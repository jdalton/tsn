import { readFileSync } from "node:fs";
import { moduleEdges, resolveEdges, type GraphFile } from "./module-graph.ts";
import { OsFs } from "./resolve.ts";
import { readSnapshot } from "./snapshot.ts";

const [, , input, nodeLib] = process.argv;
if (!input || !nodeLib || process.argv.length !== 4) {
  console.error("usage: graph <snapshot.bin> <lib/node directory>");
  process.exit(2);
}
const fs = new OsFs();
if (input === "--check-v1") {
  const files: GraphFile[] = JSON.parse(readFileSync(0, "utf8"));
  const edges = resolveEdges(files, fs, fs.real(nodeLib));
  for (const edge of edges) console.log(JSON.stringify(edge));
  console.log("TSN-GRAPH/1 " + edges.length);
} else {
  const snapshot = readSnapshot(readFileSync(input));
  for (const edge of moduleEdges(snapshot, fs, fs.real(nodeLib))) {
    console.log(JSON.stringify(edge));
  }
}
