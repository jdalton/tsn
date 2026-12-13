// fs/promises functions stored in typed fields (pi's core/tools/ls.ts defaultLsOperations): the destination's function type picks the
// lib/node form (src/codegen/nodefnval.rs node_fn_value_ctx); the value's own overloaded type (with BigIntStats / URL forms) is not needed.
// (pi's fields return `Promise<{ isDirectory: () => boolean }> | …`: that union is a dynamic value and stops explicitly when awaited,
// and class Stats → `{ isDirectory: () => boolean }` is a separate conversion gap.)
import { readdir as fsReaddir, stat as fsStat } from "node:fs/promises";
import { existsSync, type Stats } from "node:fs";
interface LsOperations {
  exists: (absolutePath: string) => boolean;
  stat: (absolutePath: string) => Promise<Stats>;
  readdir: (absolutePath: string) => Promise<string[]>;
}
const ops: LsOperations = { exists: (p) => existsSync(p), stat: fsStat, readdir: fsReaddir };
async function main(): Promise<void> {
  const s = await ops.stat("/tmp");
  console.log(s.isDirectory(), await ops.exists("/nonexistent-x"));
  const names = await ops.readdir("/");
  console.log(names.includes("tmp"));
  try {
    await ops.stat("/nonexistent-y");
  } catch (e) {
    console.log((e as NodeJS.ErrnoException).code);
  }
}
main();
