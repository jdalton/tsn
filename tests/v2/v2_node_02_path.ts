export {};
import * as path from "path";
import { join, posix } from "node:path";
import p2 from "node:path";

const samples = ["", "/", "//", "a", "a/", "/a/b/c", "a/b/../c", "./x/./y", "../..", "/a//b///c/", ".hidden", "file.", "a.b/c.d.e", "x/.y.z", "..."];
for (const s of samples) {
  console.log(JSON.stringify(s), path.normalize(s), path.dirname(s), path.basename(s), path.extname(s), path.isAbsolute(s));
  const q = path.parse(s);
  console.log(" ", q.root, q.dir, q.base, q.ext, q.name, path.format(q));
}
console.log(join("a", "b", "../c", "d"), path.join(), path.join("", ""), posix.join("/x", "y"), p2.join("u", "v"));
console.log(path.relative("/a/b/c", "/a/d"), path.relative("/a", "/a/b/c"), path.relative("/a/b", "/a/b"));
console.log(path.resolve("/x", "y", "../z"), path.resolve("/") , path.basename("/a/b.txt", ".txt"), path.basename("b.txt", "b.txt"));
console.log(path.sep, path.delimiter, path.posix === posix, p2.posix.sep, path.toNamespacedPath("/q"));
console.log(path.format({ dir: "/d", name: "n", ext: "e" }), path.format({ root: "/", base: "b" }));
