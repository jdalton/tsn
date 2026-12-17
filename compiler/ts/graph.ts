import { componentRanks } from "./components.ts";
import { mayEmit } from "./emit-policy.ts";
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
if (input === "--check-v2") {
  type LiveFile = GraphFile & { runtime: boolean; decorated: boolean };
  const request: { files: LiveFile[]; deps: number[][] } = JSON.parse(readFileSync(0, "utf8"));
  const files = request.files;
  for (const file of files) {
    if (typeof file.runtime !== "boolean" || typeof file.decorated !== "boolean") process.exit(2);
    if (!mayEmit(file.runtime, file.decorated)) process.exit(1);
  }
  const edges = resolveEdges(files, fs, fs.real(nodeLib));
  const ranks = componentRanks(request.deps);
  for (const edge of edges) console.log(JSON.stringify(edge));
  console.log("TSN-GRAPH/2 " + edges.length);
  console.log("TSN-SCC/1" + (ranks.length ? " " + ranks.join(" ") : ""));
} else {
  const snapshot = readSnapshot(readFileSync(input));
  for (const edge of moduleEdges(snapshot, fs, fs.real(nodeLib))) {
    console.log(JSON.stringify(edge));
  }
}
