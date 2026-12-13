import path from "node:path";
import { win32 } from "path";

const w = path.win32;
const samples = ["", "C:", "C:\\", "C:\\a\\b", "c:/a//b/../c", "\\\\server\\share\\x", "\\\\?\\C:\\long", "a\\b\\", "..\\..\\x", "CON:", "file.txt", "C:file", "/mixed\\seps/"];
for (const s of samples) {
  const q = w.parse(s);
  console.log(JSON.stringify([s, w.normalize(s), w.dirname(s), w.basename(s), w.extname(s), w.isAbsolute(s), q.root, q.dir, q.base, q.ext, q.name, w.format(q), w.toNamespacedPath(s)]));
}
console.log(JSON.stringify([w.join("C:\\a", "b", "..\\c"), w.join("\\\\srv", "share", "d"), w.join(), w.relative("C:\\a\\b", "C:\\a\\c\\d"), w.relative("C:\\x", "D:\\y")]));
console.log(JSON.stringify([w.resolve("C:\\a", "b"), w.resolve("D:\\", "..", "e"), w.basename("C:\\x\\y.txt", ".txt")]));
console.log(w.sep, w.delimiter, w === win32, w.win32 === w, w.posix === path.posix, path.posix.win32 === w);
