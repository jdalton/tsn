// path edge cases: empty string, trailing slash, ".", "..", several consecutive slashes, non-ASCII, root directory, basename with suffix.
// Run every member through and compare byte-for-byte with Node's output.
import { join, resolve, dirname, basename, extname, relative, isAbsolute, normalize, sep, delimiter, parse, format, toNamespacedPath, posix } from "node:path";

const samples: string[] = [
  "",
  ".",
  "..",
  "/",
  "//",
  "///",
  "a",
  "a/",
  "a//",
  "a/b",
  "a/b/",
  "/a/b",
  "/a/b/",
  "a//b",
  "a/./b",
  "a/../b",
  "../a",
  "../../a/b",
  "/..",
  "/../a",
  "./a",
  ".hidden",
  ".hidden.file",
  "file.",
  "file..txt",
  "a.b.c",
  "中文/文件.txt",
  "😀/数据.json",
  "/中文/目录/",
  "x/y/z.txt",
  "/x/y/z.txt",
  "C:/windows/esque",
  "with space/a b.txt",
  "-",
  "...",
  "a/b/c/../../d",
];

console.log("sep [" + sep + "] delimiter [" + delimiter + "]");

for (const s of samples) {
  console.log("样本 [" + s + "]");
  console.log("  normalize [" + normalize(s) + "]");
  console.log("  dirname   [" + dirname(s) + "]");
  console.log("  basename  [" + basename(s) + "]");
  console.log("  extname   [" + extname(s) + "]");
  console.log("  isAbsolute " + String(isAbsolute(s)));
  console.log("  resolve   [" + resolve(s) + "]");
  console.log("  posix.resolve [" + posix.resolve(s) + "]");
  console.log("  toNamespacedPath [" + toNamespacedPath(s) + "]");
  const p = parse(s);
  console.log("  parse root[" + p.root + "] dir[" + p.dir + "] base[" + p.base + "] ext[" + p.ext + "] name[" + p.name + "]");
  console.log("  format    [" + format(p) + "]");
  console.log("  roundtrip " + String(format(parse(s)) === s));
}

// join / resolve with multiple arguments
const groups: string[][] = [
  [],
  [""],
  ["", ""],
  ["a"],
  ["a", ""],
  ["a", "b", "c"],
  ["a/", "/b"],
  ["/a", "/b"],
  ["a", "..", "b"],
  ["a", "../..", "b"],
  ["/", "a"],
  ["/", "..", "a"],
  ["", "a", "", "b", ""],
  ["中文", "文件.txt"],
  ["a/b/", "/c/", "/d/"],
];
for (const g of groups) {
  console.log("参数 [" + g.join("|") + "]");
  console.log("  join    [" + joinAll(g) + "]");
  console.log("  resolve [" + resolveAll(g) + "]");
}

function joinAll(parts: string[]): string {
  if (parts.length === 0) return join();
  if (parts.length === 1) return join(parts[0]);
  if (parts.length === 2) return join(parts[0], parts[1]);
  if (parts.length === 3) return join(parts[0], parts[1], parts[2]);
  return join(parts[0], parts[1], parts[2], parts[3], parts[4]);
}

function resolveAll(parts: string[]): string {
  if (parts.length === 0) return resolve();
  if (parts.length === 1) return resolve(parts[0]);
  if (parts.length === 2) return resolve(parts[0], parts[1]);
  return resolve(parts[0], parts[1], parts[2]);
}

// basename with suffix
const suffixes: string[][] = [
  ["a/b.txt", ".txt"],
  ["a/b.txt", "txt"],
  ["a/b.txt", ".md"],
  ["a/b.txt", ""],
  ["a/b.txt", "b.txt"],
  ["file", "file"],
  ["file.tar.gz", ".gz"],
  ["中文.txt", ".txt"],
];
for (const pair of suffixes) console.log("basename [" + pair[0] + "] [" + pair[1] + "] → [" + basename(pair[0], pair[1]) + "]");

// Several inputs to format (only dir, only root, only base, name+ext)
const objs: string[][] = [
  ["dir", "/a/b", "", "", ""],
  ["root", "/", "", "", ""],
  ["base", "", "x.txt", "", ""],
  ["name+ext", "", "", "x", "txt"],
  ["name+ext-dot", "", "", "x", ".txt"],
  ["dir+base", "/a", "x.txt", "", ""],
  ["root+name+ext", "/", "", "x", "txt"],
  ["全空", "", "", "", ""],
];
for (const o of objs) {
  const out = format({ dir: o[1], base: o[2], name: o[3], ext: o[4] });
  const out2 = format({ root: o[1], name: o[3], ext: o[4], base: o[2] });
  console.log("format " + o[0] + " [" + out + "] / root 形式 [" + out2 + "]");
}

// relative edge cases
const rels: string[][] = [
  ["/a/b", "/a/b"],
  ["/a/b", "/a/b/c"],
  ["/a/b/c", "/a/b"],
  ["/a/b", "/x/y"],
  ["/", "/a"],
  ["/a", "/"],
  ["a/b", "a/c"],
  ["/a/b/", "/a/b/c/"],
  ["/中文/一", "/中文/二/三"],
  ["/a", "/a"],
  ["/a/b", "/a/bb"],
];
for (const r of rels) {
  console.log("relative [" + r[0] + "] [" + r[1] + "] → [" + relative(r[0], r[1]) + "] [" + posix.relative(r[0], r[1]) + "]");
}

// The posix members and the default export give the same results
console.log("posix 别名 " + String(posix.join("a", "b", "..", "c") === join("a", "b", "..", "c")), posix.sep, posix.delimiter);
console.log("posix.extname " + posix.extname("x/y.tar.gz"), "posix.basename " + posix.basename("/a/b/"), "posix.dirname " + posix.dirname("/a/b/"));
console.log("posix.isAbsolute " + String(posix.isAbsolute("/x")) + " " + String(posix.isAbsolute("x")));
console.log("posix.normalize " + posix.normalize("./a//b/../c"));
