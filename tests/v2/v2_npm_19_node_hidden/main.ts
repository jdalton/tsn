import { createRequire } from "node:module";
import probe from "entry";

probe();
const entry = createRequire(import.meta.url).resolve("entry");
const resolve = createRequire(entry).resolve;
for (const spec of [".hidden/tool", "..hidden/tool"]) {
  console.log("dynamic", spec, resolve(spec).split("/").slice(-3).join("/"));
  try {
    import.meta.resolve(spec);
    console.log("unexpected ESM success");
  } catch (e) {
    console.log("esm", e instanceof TypeError, (e as NodeJS.ErrnoException).code);
  }
}
