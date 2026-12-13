// Tests path.dirname / basename / extname: produce statistics by directory and extension for a batch of uploaded files.
import { basename, dirname, extname } from "node:path";

const uploads = [
  "/data/in/report.final.pdf",
  "/data/in/photo.JPG",
  "/data/in/archive.tar.gz",
  "/data/in/.gitignore",
  "/data/in/Makefile",
  "/data/tmp/notes.",
  "/data/tmp/..hidden",
  "relative/dir/file.txt",
  "file.txt",
  "/",
  "",
  "/trailing/slash/",
  "//double//slashes//x.y",
  "a/b/.",
  "a/b/..",
  ".",
  "..",
];
let withExt = 0;
for (const u of uploads) {
  const ext = extname(u);
  if (ext.length > 0) withExt++;
  console.log("[" + dirname(u) + "] [" + basename(u) + "] [" + ext + "]");
}
console.log("with ext " + withExt + " of " + uploads.length);
console.log(basename("/a/b/report.pdf", ".pdf"));
console.log(basename("/a/b/report.pdf", "pdf"));
console.log(basename("/a/b/report.pdf", "report.pdf"));
console.log(basename("/a/b/report.pdf", ".txt"));
console.log(basename("report.pdf/", ".pdf"));
console.log(basename("aaa", "a"));
console.log(basename("/x/y///", "y"));
console.log(basename("a", "abc"));
console.log(dirname("/a"));
console.log(dirname("//a"));
console.log(dirname("a//b//"));
