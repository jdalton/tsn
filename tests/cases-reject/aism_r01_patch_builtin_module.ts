// 期望运行时报错：TsnUnsupportedError
// tsn-types: node
// coding-agent's utils/photon.ts shape: a built-in module object viewed as a plain object type to replace one of its members.
// In Node the patch is seen by every default-import / require caller (`os.homedir()` below prints "/patched"); tsn's calls to
// os.homedir are static, so the patch cannot be honoured. Runtime-unsupported (decision 2026-12-06): making the view throws
// TsnUnsupportedError where it runs, so a guard's fallback runs; the expected output is tsn's.
import os from "node:os";
import("node:os").then((m) => {
  try {
    const mutableOs = m.default as { homedir: () => string };
    const original = mutableOs.homedir;
    mutableOs.homedir = () => "/patched";
    console.log(os.homedir());
    mutableOs.homedir = original;
  } catch (e) {
    console.log((e as Error).name, (e as Error).message);
  }
  console.log(os.homedir() === "/patched");
});
