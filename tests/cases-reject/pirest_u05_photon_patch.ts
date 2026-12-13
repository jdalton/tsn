// 期望运行时报错：TsnUnsupportedError
// tsn-types: node
// pi's coding-agent/src/utils/photon.ts shape: createRequire's fs, typeof fs.readFileSync values, and the patch through a view of the module
// object, which is runtime-unsupported: the load rejects with TsnUnsupportedError (the expected output is tsn's; Node prints "loaded x").
import { createRequire } from "module";
const require = createRequire("/tmp/main.js");
const fs = require("fs") as typeof import("fs");
type ReadFileSync = typeof fs.readFileSync;
function patch(): () => void {
  const originalReadFileSync: ReadFileSync = fs.readFileSync.bind(fs);
  const mutableFs = fs as { readFileSync: ReadFileSync };
  const patched: ReadFileSync = ((...args: Parameters<ReadFileSync>) => originalReadFileSync(...args)) as ReadFileSync;
  try {
    mutableFs.readFileSync = patched;
  } catch {
    Object.defineProperty(fs, "readFileSync", { value: patched, writable: true, configurable: true });
  }
  return () => {
    mutableFs.readFileSync = originalReadFileSync;
  };
}
export async function load(): Promise<string | null> {
  const restore = patch();
  try {
    return "x";
  } finally {
    restore();
  }
}
load().then((v) => console.log("loaded", v), (e) => console.log("rejected", (e as Error).name, (e as Error).message));
try {
  const m2 = fs as unknown as { existsSync: (p: string) => boolean };
  console.log("no throw", typeof m2);
} catch (e) {
  console.log("as unknown as:", (e as Error).name);
}
