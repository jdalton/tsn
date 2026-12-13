export {};
// Runtime import.meta.resolve(specifier) against node_modules with ESM "import" exports condition,
// subpaths, scoped packages, ERR_PACKAGE_PATH_NOT_EXPORTED, and ERR_MODULE_NOT_FOUND.
const resolve = (s: string): string => import.meta.resolve(s);
const tail = (u: string): string => u.split("/").slice(-3).join("/");

console.log("dual-main", tail(resolve("dualpkg")), resolve("dualpkg").startsWith("file:///"));
console.log("dual-sub", tail(resolve("dualpkg/sub")));
console.log("scoped", tail(resolve("@scope/scoped")));

// Also via import.meta object property
const meta = import.meta;
console.log("meta-obj", tail(meta.resolve("dualpkg")));

for (const spec of ["dualpkg/private", "@cursor/sdk", "nonexistent-pkg-abc"]) {
  try {
    resolve(spec);
    console.log("err", spec, "UNEXPECTED_OK");
  } catch (e: any) {
    console.log("err", spec, e.code);
  }
}
