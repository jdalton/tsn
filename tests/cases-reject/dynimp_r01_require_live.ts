// expect-error: require(...) is not supported yet
// tsn-types: node
// A live `require` (not in a branch ruled out at compile time, unlike pi's Bun-only one in provider-env.ts): in an ES module Node throws
// ReferenceError, in CommonJS it loads the module at runtime. Previously tsn emitted a non-existent C variable v_require (invalid C).
function load(): string {
  try {
    const { readFileSync } = require("node:fs") as { readFileSync(path: string, encoding: BufferEncoding): string };
    return readFileSync("/proc/self/stat", "utf-8").slice(0, 0) + "read";
  } catch (e) {
    return "error: " + (e as Error).name;
  }
}
console.log(load());
