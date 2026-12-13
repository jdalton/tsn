// node:module: builtinModules, isBuiltin, createRequire(...).resolve (v2 built-in module)
import { builtinModules, isBuiltin, createRequire } from "node:module";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";

console.log(builtinModules.length > 50, builtinModules.includes("fs"), builtinModules.includes("node:test"));
for (const n of ["fs", "node:fs", "fs/promises", "node:sqlite", "sqlite", "node:test", "test", "nope", "node:nope", "path/posix", ""]) {
  console.log(n, isBuiltin(n));
}

const root = realpathSync(mkdtempSync(tmpdir() + "/v2mod-"));
const rel = (p: string): string => p.startsWith(root) ? "<root>" + p.slice(root.length) : p;
mkdirSync(root + "/app/lib", { recursive: true });
writeFileSync(root + "/app/main.js", "");
writeFileSync(root + "/app/lib/util.js", "");
writeFileSync(root + "/app/data.json", "{}");
mkdirSync(root + "/app/dir");
writeFileSync(root + "/app/dir/index.js", "");
mkdirSync(root + "/node_modules/plain/lib", { recursive: true });
writeFileSync(root + "/node_modules/plain/package.json", JSON.stringify({ main: "lib/entry" }));
writeFileSync(root + "/node_modules/plain/lib/entry.js", "");
writeFileSync(root + "/node_modules/plain/other.js", "");
mkdirSync(root + "/node_modules/@sc/ex/dist/sub", { recursive: true });
writeFileSync(root + "/node_modules/@sc/ex/package.json", JSON.stringify({
  exports: { ".": { import: "./dist/esm.mjs", require: "./dist/cjs.js" }, "./sub/*": "./dist/sub/*.js", "./pkg": "./package.json" },
}));
writeFileSync(root + "/node_modules/@sc/ex/dist/cjs.js", "");
writeFileSync(root + "/node_modules/@sc/ex/dist/sub/a.js", "");

const req = createRequire(root + "/app/main.js");
const reqUrl = createRequire("file://" + root + "/app/lib/x.js");
console.log(typeof req, typeof req.resolve);
for (const r of ["./lib/util", "./lib/util.js", "./data.json", "./dir", "../node_modules/plain", "plain", "plain/other", "@sc/ex", "@sc/ex/sub/a", "@sc/ex/pkg", "fs", "node:path"]) {
  console.log(r, "->", rel(req.resolve(r)));
}
console.log(rel(reqUrl.resolve("./util")), rel(reqUrl.resolve("plain")));
for (const r of ["./missing", "nopkg", "@sc/ex/nothere"]) {
  try {
    req.resolve(r);
    console.log("resolved?", r);
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log(err.code, err.message.split("\n")[0].split(root).join("<root>"));
  }
}
try {
  createRequire("relative/path.js");
} catch (e) {
  const err = e as Error & { code?: string };
  console.log(err.name, err.code, err.message);
}
rmSync(root, { recursive: true, force: true });
