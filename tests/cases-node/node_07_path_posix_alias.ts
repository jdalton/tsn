// Tests path.posix: on Linux, path.posix is path itself, so the two forms give the same result.
import path from "path";
import { posix } from "node:path";

const files = ["a/b/../c.txt", "/x//y/z.tar.gz", "./rel/./p"];
let same = 0;
for (const f of files) {
  const a = path.normalize(f);
  const b = path.posix.normalize(f);
  const c = posix.normalize(f);
  if (a === b && b === c) same++;
  console.log(a, path.posix.basename(f), posix.extname(f), path.posix.dirname(f));
}
console.log("same " + same);
console.log(path.posix.join("a", "b"), posix.join("c", "..", "d"), path.posix.sep, posix.delimiter);
console.log(path.posix.relative("/a/b", "/a/c"), posix.isAbsolute("/q"), path.posix.posix.sep);
const pp = path.posix.parse("/m/n.o");
console.log(pp.dir, pp.base, pp.ext, pp.name);
console.log(path.toNamespacedPath("/keep/as/is"));
