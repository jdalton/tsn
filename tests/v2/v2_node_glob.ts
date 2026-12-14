export {};
// path.matchesGlob (posix + win32) and fs.globSync / fs.glob / fs.promises.glob, checked byte-for-byte against Node 24.
import * as path from "node:path";
import * as fs from "node:fs";
import * as fsp from "node:fs/promises";
import * as os from "node:os";

// ---- path.matchesGlob ----
const matchCases: [string, string][] = [
  ["/a/b", "/a/*"], ["/a/b", "/a/**"], ["/a/b/c", "/a/**"], ["/a/b", "/a/?"],
  ["/a/bc", "/a/?"], ["/a/b", "/a/{b,c}"], ["/a/c", "/a/{b,c}"], ["/a/d", "/a/{b,c}"],
  ["/a/bd", "/a/{b,c}"], ["/a/b", "/a/[bc]"], ["/a/c", "/a/[bc]"], ["/a/d", "/a/[bc]"],
  ["/a/b", "/a/[!d]"], ["/a/d", "/a/[!d]"], ["/a/b", "/a/[^d]"], ["/a/d", "/a/[^d]"],
  ["/a/b", "/a/[a-z]"], ["/a/1", "/a/[a-z]"], ["/a/.b", "/a/*"], ["/a/.b", "/a/.*"],
  ["/a/.b", "/a/**"], ["/a/.b/c", "/a/**"], [".b", "*"], [".b", ".*"],
  ["/a/x/y/z", "/a/**/z"], ["/a/x/y/z", "/a/**"], ["/a/x/y/z", "**/z"], ["/a/x/y/z", "**"],
  ["a/x/y/z", "**/z"], ["a/b", "a/*"], ["a/b", "/*"], ["/a/b", "a/*"],
  ["/a/bx", "/a/{b,{c,d}}"], ["/a/c", "/a/{b,{c,d}}"], ["/a/d", "/a/{b,{c,d}}"],
  ["/a/*", "/a/\\*"], ["/a/b", "/a/\\*"], ["/a/b", "/a/\\b"], ["/a/b/", "/a/*"],
  ["/a/b/", "/a/b/"], ["/a/b", "/a/b/"], ["/a/b", "/a/?b"], ["/a/cb", "/a/?b"],
  ["/a/b", "/*/?"], ["/a/b", "/a/**/b"], ["/a/x/b", "/a/**/b"], ["/a/x/y/b", "/a/**/b"],
  ["/a/b", "/a/**/*"], ["/a/b/c", "/a/**/*"], ["/a", "/a/**"], ["/", "/**"],
  ["/a/b", "/a/*{b,c}*"], ["/a/xb", "/a/*{b,c}*"], ["/a/xc", "/a/*{b,c}*"],
  ["/a/b", "/a/[a-z]/b"], ["/a/b/c", "**/b/**"], ["/a/b/c/d", "**/c/**"],
  ["a", "a"], ["a", "*"], ["ab", "a*"], ["ab", "a?"], ["ab", "?b"], ["ab", "?*"],
  ["", "*"], ["", ""], ["/", "/"], ["/", "*"], ["/a", "**/a"], ["a", "**/a"],
  ["x/y/a", "**/a"], ["x/y/a", "**/y/a"], ["x/y/a", "**/x/y/a"],
  ["/a/b", "**/b"], ["/b", "**/b"], ["b", "**/b"], ["/a/b", "**"],
  ["/a/.b", "**/.b"], ["/a/.b", "**/.*"], ["/a/x/.b", "**/.b"],
  ["/a/b", "/a/[]"], ["/a/b", "/a/[!]"], ["/a/-", "/a/[-]"], ["/a/b", "/a/[-b]"],
  ["/a/x", "/a/[^b]"], ["/a/b", "/a/[^b]"], ["/a/c", "/a/[a-c]"], ["/a/c", "/a/[a-d]"],
  ["/a/b", "/a/{b}"], ["/a/", "/a/{b,}"], ["/a/b", "/a/{b,}"], ["/a/", "/a/{b,c}"],
  ["/a/bc", "/a/{b,c}{,d}"], ["/a/bd", "/a/{b,c}{,d}"], ["/a/cd", "/a/{b,c}{,d}"],
  ["/a/b1", "/a/{b,[0-9]}"], ["/a/1", "/a/{b,[0-9]}"], ["/a/b2", "/a/{b,[0-9]}"],
  ["/a/ab", "/a/{a,b}{b,c}"], ["/a/ac", "/a/{a,b}{b,c}"], ["/a/bb", "/a/{a,b}{b,c}"],
  ["/a/bc", "/a/{a,b}{b,c}"], ["/a/b", "/a/{1..3}"], ["/a/1", "/a/{1..3}"], ["/a/2", "/a/{1..3}"],
  ["/a/3", "/a/{1..3}"], ["/a/4", "/a/{1..3}"], ["/a/c", "/a/{a..c}"], ["/a/b", "/a/{a..c}"],
  ["/a/3", "/a/{3..1}"], ["/a/1", "/a/{3..1}"], ["/a/2", "/a/{3..1}"],
  ["/a/bb", "/a/*b"], ["/a/bbb", "/a/*b"], ["/a/b", "/a/*b"], ["/a/ab", "/a/*b"],
  ["/a/b/c", "/a/*/c"], ["/a//c", "/a/*/c"], ["/a/x/c", "/a/*/c"],
  ["/a/b", "/a/[!a-z]"], ["/a/B", "/a/[!a-z]"], ["/a/1", "/a/[!a-z]"],
  ["/a/bb", "/a/[a-c]*"], ["/a/cd", "/a/[a-c]*"],
  ["/a/b/c", "/a/**/"], ["/a/b/c", "/a/**/**"], ["/a/b/c", "/a/**/**/c"],
  ["/a/b", "/a/**/**/b"], ["/a/x/y/b", "/a/**/**/b"],
  ["foo/bar", "foo/**"], ["foo", "foo/**"], ["foo/", "foo/**"], ["foo/bar/baz", "foo/**"],
  ["foo/bar", "foo/*/bar"], ["foo/x/bar", "foo/*/bar"], ["foo/x/y/bar", "foo/*/bar"],
  ["foo/bar", "**/*/bar"], ["foo/x/bar", "**/*/bar"],
  [".foo", "**"], [".foo/bar", "**"], ["foo/.bar", "**"], ["foo/.bar", "**/*"],
  ["/a/b", "/*/*"], ["/a/b", "/*/**"], ["/a/b/c", "/*/**"],
  ["/a/b", "/a/\\?"], ["/a/bb", "/a/\\?"], ["/a/b", "/a/\\b"],
  ["/a/[", "/a/\\["], ["/a/b", "/a/\\["],
];
for (const [p, pat] of matchCases) {
  console.log("posix", JSON.stringify(p), JSON.stringify(pat), path.matchesGlob(p, pat));
}
for (const [p, pat] of matchCases) {
  console.log("win32", JSON.stringify(p), JSON.stringify(pat), path.win32.matchesGlob(p, pat));
}
// the three entry points of the posix half agree, and the named import is the same function
console.log("same", path.matchesGlob("a/b", "*/b"), path.posix.matchesGlob("a/b", "*/b"));

// ---- fs.globSync / fs.glob / fs.promises.glob ----
const root = path.join(os.tmpdir(), "tsn-glob-e2e");
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(root, { recursive: true });
function mk(p: string, dir: boolean): void {
  const full = path.join(root, p);
  if (dir) fs.mkdirSync(full, { recursive: true });
  else {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, "x");
  }
}
mk("a.txt", false);
mk("b.txt", false);
mk("c.js", false);
mk(".hidden", false);
mk("sub/x.txt", false);
mk("sub/y.js", false);
mk("sub/deep/z.txt", false);
mk("sub/deep/w.js", false);
mk("sub/.dotfile", false);
mk("sub/dir1/f1", false);
mk("sub/dir1/f2.js", false);
mk("sub/dir2/g1.txt", false);

function direntOf(e: unknown): string {
  const d = e as { name: string; parentPath: string; isFile(): boolean; isDirectory(): boolean };
  return `<${d.isDirectory() ? "dir" : d.isFile() ? "file" : "other"} ${d.name} ${d.parentPath}>`;
}
function show(label: string, r: unknown[]): void {
  console.log(label, JSON.stringify(r.map((e) => (typeof e === "object" && e !== null ? direntOf(e) : e))));
}
show("s1", fs.globSync("*.txt", { cwd: root }));
show("s2", fs.globSync(["*.txt", "*.js"], { cwd: root }));
show("s3", fs.globSync("**/*.txt", { cwd: root }));
show("s4", fs.globSync("sub/**/*.txt", { cwd: root }));
show("s5", fs.globSync("sub/*.txt", { cwd: root }));
show("s6", fs.globSync("sub/**", { cwd: root }));
show("s7", fs.globSync("**", { cwd: root }));
show("s8", fs.globSync("*", { cwd: root }));
show("s9", fs.globSync("sub/deep/*.txt", { cwd: root }));
show("s10", fs.globSync("*.txt", { cwd: path.join(root, "sub") }));
show("s11", fs.globSync("**/*.txt", { cwd: path.join(root, "sub") }));
show("s12", fs.globSync("**/*.txt", { cwd: path.join(root, "sub"), exclude: ["deep/**"] }));
show("s13", fs.globSync("**/*", { cwd: root, exclude: (e: string) => typeof e === "string" && e.endsWith(".js") }));
show("s14", fs.globSync("**/*", { cwd: root, withFileTypes: true }));
show("s15", fs.globSync("sub/deep/", { cwd: root }));
show("s16", fs.globSync("sub/deep", { cwd: root }));
show("s17", fs.globSync("*.txt", { cwd: root, withFileTypes: true }));
show("s18", fs.globSync(".hidden", { cwd: root }));
show("s19", fs.globSync("*", { cwd: root }));
show("s20", fs.globSync("**/.dotfile", { cwd: root }));
show("s21", fs.globSync("**/*.js", { cwd: root }));
show("s22", fs.globSync("sub/dir?/f*", { cwd: root }));
show("s23", fs.globSync("sub/dir{1,2}/*", { cwd: root }));
show("s24", fs.globSync("sub/[d]*/*", { cwd: root }));
show("s25", fs.globSync("sub/deep/../*.txt", { cwd: root }));
show("s26", fs.globSync("**/deep/**", { cwd: root }));
show("s27", fs.globSync(["*.txt", "sub/*.txt", "**/*.txt"], { cwd: root }));
show("s28", fs.globSync("**/*", { cwd: root, exclude: ["sub/deep/**"] }));
show("s29", fs.globSync("sub/deep/*.js", { cwd: root, withFileTypes: true }));
show("s30", fs.globSync("**/*.txt", { cwd: root, exclude: (e: string) => e.includes("deep") }));
show("s31", fs.globSync("sub/nonexistent/**", { cwd: root }));
show("s32", fs.globSync("**/missing/**", { cwd: root }));
show("s33", fs.globSync(["sub/**", "*.txt"], { cwd: root }));
show("s34", fs.globSync("**/*", { cwd: root, withFileTypes: true, exclude: (e: unknown) => (e as { isFile(): boolean; name: string }).isFile() && (e as { name: string }).name.endsWith(".js") }));
show("s35", fs.globSync("**/*", { cwd: root, withFileTypes: true, exclude: ["sub/deep/**"] }));
show("s36", fs.globSync("*.txt", { cwd: new URL("file://" + root) }));

async function main(): Promise<void> {
  const g = (label: string, pat: string | string[], opts: object): Promise<void> => new Promise((resolve) => {
    fs.glob(pat, opts, (err: unknown, r: unknown[]) => {
      if (err) console.log(label, "ERR", (err as { code?: string }).code);
      else show(label, r);
      resolve();
    });
  });
  await g("g1", "**/*.txt", { cwd: root });
  await g("g2", ["*.txt", "*.js"], { cwd: root });
  await g("g3", "**/*", { cwd: root, withFileTypes: true });
  await g("g4", "**/*.txt", { cwd: root, exclude: ["sub/**"] });
  const acc: string[] = [];
  for await (const e of fsp.glob("sub/**/*.js", { cwd: root })) acc.push(e as string);
  console.log("p1", JSON.stringify(acc));
  const acc2: string[] = [];
  for await (const e of fsp.glob("*.txt", { cwd: root, withFileTypes: true })) acc2.push(direntOf(e));
  console.log("p2", JSON.stringify(acc2));
}
main();
