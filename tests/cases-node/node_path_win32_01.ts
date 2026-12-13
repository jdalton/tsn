import { delimiter, join, win32 } from "node:path";
import * as path from "path";

const SUFFIX = win32.join("usr", "bin", "sh.exe");
console.log(SUFFIX, delimiter, join("a", "b"), win32.sep, win32.delimiter);
const cases = ["C:\\Program Files\\Git\\usr\\bin\\sh.exe", "c:/a/b/../c/", "\\\\server\\share", "\\\\server\\share\\x\\..\\y",
  "a\\b\\..\\..\\..\\c", "C:", "C:x\\..", "", ".", "/", "//foo//bar", "\\\\?\\C:\\x", "COM1:x", "a:b", "x/./y/", "\\\\.\\PHYSICALDRIVE0"];
for (const c of cases) {
  console.log(JSON.stringify(c), win32.normalize(c), win32.isAbsolute(c), win32.dirname(c), win32.basename(c), win32.basename(c, ".exe"), win32.extname(c));
}
const gitShell = win32.normalize("C:/Program Files/Git/usr/bin/sh.exe\n".trim());
console.log(win32.join(gitShell.slice(0, -SUFFIX.length), "bin", "bash.exe").toLowerCase());
console.log(win32.join("//server", "share"), win32.join("", ""), win32.join("C:\\", "..", "x"), path.win32.join("a", "COM1:", "b/c"));
console.log(win32.resolve("C:\\base", "rel\\x"), win32.resolve("D:\\x", "C:\\y", "z"), win32.resolve("\\\\srv\\sh\\a", "..\\b"));
console.log(win32.resolve("x").endsWith("\\x"), win32.resolve().includes("/"));
