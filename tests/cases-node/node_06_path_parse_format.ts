// Tests path.parse / path.format: split a file path apart, change the extension and reassemble it.
import * as path from "path";

function retarget(p: string, ext: string): string {
  const parts = path.parse(p);
  return path.format({ dir: parts.dir, name: parts.name, ext: ext });
}

const sources = ["/src/app/main.ts", "lib/util.test.ts", "index.ts", "/root.ts", ".env", "/a/b/", "noext", "/", "", "a/b/c.d.e", "x/.hidden.txt", "//x"];
for (const s of sources) {
  const p = path.parse(s);
  console.log("<" + s + "> root=" + p.root + " dir=" + p.dir + " base=" + p.base + " ext=" + p.ext + " name=" + p.name);
  console.log("  -> " + retarget(s, ".js") + " | " + path.format(p));
}
console.log(path.format({ root: "/", base: "file.txt" }));
console.log(path.format({ root: "/", dir: "/home/u", base: "file.txt", ext: ".ignored" }));
console.log(path.format({ name: "file", ext: "txt" }));
console.log(path.format({ name: "file", ext: ".txt" }));
console.log(path.format({ dir: "d", name: "n" }));
console.log(path.format({ root: "/r/", name: "n" }));
console.log(path.format({}));
console.log(path.format({ dir: "/same", root: "/same", base: "b" }));
