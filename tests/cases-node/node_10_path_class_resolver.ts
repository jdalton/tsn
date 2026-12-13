// Test using path in a class: a small resolver that resolves a module name to candidate file paths.
import * as path from "node:path";

class Resolver {
  private roots: string[];
  private exts: string[];
  constructor(roots: string[], exts: string[]) {
    this.roots = roots;
    this.exts = exts;
  }
  candidates(spec: string): string[] {
    const out: string[] = [];
    if (path.isAbsolute(spec)) {
      out.push(path.normalize(spec));
      return out;
    }
    for (const r of this.roots) {
      const base = path.resolve(r, spec);
      if (path.extname(base) !== "") {
        out.push(base);
        continue;
      }
      for (const e of this.exts) out.push(base + e);
      out.push(path.join(base, "index" + this.exts[0]));
    }
    return out;
  }
}

const r = new Resolver(["/app/src", "/app/node_modules"], [".ts", ".js"]);
for (const spec of ["./util", "lib/core.ts", "/abs//x/../y.ts", "../outside"]) {
  const c = r.candidates(spec);
  console.log(spec + " -> " + c.length);
  for (const x of c) console.log("  " + x + " [" + path.relative("/app", x) + "]");
}
