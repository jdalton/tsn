// Test symlink / readlink / realpath / lstat: relative and absolute link targets, links pointing to links, and readlink on a regular file reports EINVAL.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-65-"));
  await fsp.writeFile(path.join(root, "a.txt"), "content a");
  await fsp.mkdir(path.join(root, "dir"));
  await fsp.writeFile(path.join(root, "dir", "inner.txt"), "content inner");

  // Relative target: reading it back gives exactly the string that was written
  const rel = path.join(root, "rel-link");
  await fsp.symlink("a.txt", rel);
  console.log("rel target", (await fsp.readlink(rel)) === "a.txt");
  console.log("rel stat", (await fsp.stat(rel)).isFile(), (await fsp.stat(rel)).size);
  console.log("rel lstat", (await fsp.lstat(rel)).isSymbolicLink());
  // The two forms with encoding
  console.log("encoding form", (await fsp.readlink(rel, "utf8")) === "a.txt");
  console.log("options form", (await fsp.readlink(rel, { encoding: "utf8" })) === "a.txt");

  // Absolute target: points to a directory
  const abs = path.join(root, "abs-link");
  await fsp.symlink(path.join(root, "dir"), abs);
  console.log("abs dir", (await fsp.stat(abs)).isDirectory());
  console.log("abs readlink", (await fsp.readlink(abs)) === path.join(root, "dir"));
  console.log("through link", await fsp.readFile(path.join(abs, "inner.txt"), "utf8"));

  // A link to a link: realpath resolves all the way through
  const nested = path.join(root, "nested-link");
  await fsp.symlink("rel-link", nested);
  const realRoot = await fsp.realpath(root);
  console.log("realpath nested", (await fsp.realpath(nested)) === path.join(realRoot, "a.txt"));
  console.log("realpath dir", (await fsp.realpath(abs)) === path.join(realRoot, "dir"));
  console.log("realpath encoding form", (await fsp.realpath(rel, "utf8")) === path.join(realRoot, "a.txt"));
  console.log("realpath options form", (await fsp.realpath(rel, { encoding: "utf8" })) === path.join(realRoot, "a.txt"));

  // readlink on a regular file: EINVAL
  try {
    await fsp.readlink(path.join(root, "a.txt"));
    console.log("readlink on a file ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("readlink on a file: " + err.code + " " + err.syscall);
  }
  // Dangling link: stat reports ENOENT, lstat can see it, realpath reports ENOENT
  const dangling = path.join(root, "dangling");
  await fsp.symlink("no-such-file", dangling);
  console.log("dangling lstat", (await fsp.lstat(dangling)).isSymbolicLink(), (await fsp.readlink(dangling)) === "no-such-file");
  try {
    await fsp.stat(dangling);
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("dangling stat: " + err.code + " " + err.syscall);
  }
  try {
    await fsp.realpath(dangling);
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("dangling realpath: " + err.code + " " + err.syscall);
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
