import { helper } from "./other.ts";

function outer(): void {
  helper();
}
try {
  outer();
} catch (e) {
  // A callee with a smaller source offset can precede the caller in the location table.
  for (const line of (e as Error).stack!.split("\n").slice(1, 4)) {
    console.log(line.slice(line.lastIndexOf("/") + 1).replace(")", ""));
  }
}
