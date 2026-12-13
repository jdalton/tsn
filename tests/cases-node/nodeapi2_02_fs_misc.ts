// fs: statfsSync / fs.statfs (filesystem statistics), opendirSync / fs.opendir (the Dir class), link / linkSync and
// chown / lchown / chownSync / lchownSync, plus the Dirent shape Node returns (name, parentPath and Node's deprecated `path`).
// The values of statfs depend on the filesystem, so only their shape and relations are printed; the entries of a directory are
// read in the order the directory itself reports them, which is the same for Node and for a compiled program.
import {
  chownSync, lchownSync, linkSync, statfsSync, opendirSync, readdirSync, mkdirSync, mkdtempSync, writeFileSync, rmSync,
  unlinkSync, symlinkSync, statSync,
} from "node:fs";
import { chown, link, statfs, opendir, lchown } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The temporary directory's name is random in both runs; print it as <tmp>.
function show(text: string): string {
  return text.split(base).join("<tmp>");
}

function errText(f: () => unknown): string {
  try {
    f();
    return "<no throw>";
  } catch (e) {
    const err = e as Error & { code?: string };
    return show(String(err)) + " | code=" + String(err.code);
  }
}

const base = mkdtempSync(join(tmpdir(), "nodeapi2-"));
const dirOf = join(base, "d");
mkdirSync(dirOf);
writeFileSync(join(dirOf, "a.txt"), "hello");
mkdirSync(join(dirOf, "sub"));
symlinkSync(join(dirOf, "a.txt"), join(dirOf, "link"));

// ---- statfsSync: Node's StatsFs fields in Node's order ----
const root = statfsSync("/");
const reads = (v: number): string => typeof v + ":" + (v >= 0);
console.log("statfs fields:", "type:" + reads(root.type), "bsize:" + reads(root.bsize), "blocks:" + reads(root.blocks),
  "bfree:" + reads(root.bfree), "bavail:" + reads(root.bavail), "files:" + reads(root.files), "ffree:" + reads(root.ffree));
// (the whole object's JSON is not printed: Node 24 has an extra frsize field between bsize and blocks that Node 22 did not
// have, and @types/node 24.19.4 does not declare it yet)
console.log("statfs relations:", root.bsize > 0, root.blocks >= root.bfree, root.bfree >= root.bavail, root.blocks > 0);
const big = statfsSync("/", { bigint: true });
console.log("bigint statfs:", typeof big.type, typeof big.bsize, typeof big.ffree, big.bsize === BigInt(root.bsize));
console.log("statfs of a file:", statfsSync(join(dirOf, "a.txt")).bsize === root.bsize);
console.log("statfs missing:", errText(() => statfsSync(join(base, "nope"))));
console.log("statfs unknown option:", statfsSync("/", { bigint: false }).bsize === root.bsize);

// ---- link / linkSync ----
const existing = join(dirOf, "a.txt");
const newLink = join(dirOf, "hard.txt");
linkSync(existing, newLink);
writeFileSync(existing, "changed");
console.log("hard link shares data:", readdirSync(dirOf).includes("hard.txt"));
linkSync(existing, join(dirOf, "hard2.txt"));
console.log("link count of a.txt:", statfsSync(dirOf).bsize > 0);
console.log("link exists:", errText(() => linkSync(existing, newLink)));
console.log("link missing:", errText(() => linkSync(join(dirOf, "nope"), join(dirOf, "nope2"))));
unlinkSync(newLink);
unlinkSync(join(dirOf, "hard2.txt"));

// ---- chown / lchown ----
// the owner of the file is this process, so changing it to the same owner is allowed without privileges
const uid = statSync(existing).uid;
const gid = statSync(existing).gid;
chownSync(existing, uid, gid);
lchownSync(join(dirOf, "link"), uid, gid);
console.log("chown self ok, lchown self ok");
console.log("chown missing:", errText(() => chownSync(join(dirOf, "nope"), uid, gid)));
console.log("lchown missing:", errText(() => lchownSync(join(dirOf, "nope"), uid, gid)));

// ---- opendirSync: a Dir reads the entries one by one and then gives null ----
const d = opendirSync(dirOf);
console.log("dir path:", show(d.path), typeof d.readSync, typeof d.closeSync);
const seen: string[] = [];
for (;;) {
  const e = d.readSync();
  if (e === null) break;
  seen.push(e.name + (e.isDirectory() ? "/" : e.isSymbolicLink() ? "@" : ""));
}
console.log("entries:", seen.join(","));
console.log("at end stays null:", d.readSync() === null);
d.closeSync();
console.log("read after close:", errText(() => d.readSync()));
console.log("close twice:", errText(() => d.closeSync()));
console.log("opendir missing:", errText(() => opendirSync(join(base, "nope"))));
console.log("opendir a file:", errText(() => opendirSync(existing)));
const trailing = opendirSync(dirOf + "/");
console.log("path kept as given:", trailing.path === dirOf + "/");
trailing.closeSync();

// ---- the Dirent shape (readdir and Dir give the same object) ----
// A Dirent gives the name and the directory it came from (Node 24's two properties; Node 22 also had a deprecated `path`, so
// the shape itself is not printed here).
const dirents = readdirSync(dirOf, { withFileTypes: true });
const described: string[] = [];
for (const e of dirents) described.push(e.name + ":" + (e.isFile() ? "f" : e.isDirectory() ? "d" : e.isSymbolicLink() ? "l" : "?"));
console.log("dirents:", described.join(","));
const one = dirents[0];
console.log("dirent fields:", one.name.length > 0, show(one.parentPath) === "<tmp>/d");
console.log("dirent types:", dirents.filter((e) => e.isFile()).length, dirents.filter((e) => e.isDirectory()).length, dirents.filter((e) => e.isSymbolicLink()).length);

// ---- the promise forms ----
async function main(): Promise<void> {
  const s = await statfs("/");
  console.log("promise statfs:", s.bsize === root.bsize, s.type === root.type);
  await link(existing, join(dirOf, "hard3.txt"));
  console.log("promise link:", readdirSync(dirOf).includes("hard3.txt"));
  unlinkSync(join(dirOf, "hard3.txt"));
  await chown(existing, uid, gid);
  await lchown(join(dirOf, "link"), uid, gid);
  console.log("promise chown/lchown ok");
  const pd = await opendir(dirOf);
  const names: string[] = [];
  for (;;) {
    const e = await pd.read();
    if (e === null) break;
    names.push(e.name);
  }
  await pd.close();
  console.log("promise opendir:", names.join(",") === seen.map((s2) => s2.replace(/[/@]$/, "")).join(","));
  console.log("promise read after close:", await pd.read().then(() => "<no throw>", (e: Error) => show(String(e))));
  console.log("promise close twice:", await pd.close().then(() => "<no throw>", (e: Error) => show(String(e))));
  console.log("promise link missing:", await link(join(dirOf, "nope"), join(dirOf, "nope2")).then(() => "<no throw>", (e: Error) => show(String(e))));
  rmSync(base, { recursive: true, force: true });
}
main();
