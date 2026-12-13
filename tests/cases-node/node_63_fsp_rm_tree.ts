// Test rm: recursive deletes a whole directory tree, force makes a nonexistent path not an error, and symlinks delete only the link itself.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function build(dir: string, depth: number, width: number): Promise<number> {
  let count = 0;
  for (let i = 0; i < width; i++) {
    await fsp.writeFile(path.join(dir, "file" + i + ".txt"), "d" + depth + "i" + i);
    count++;
  }
  if (depth > 0) {
    for (let i = 0; i < 2; i++) {
      const sub = path.join(dir, "sub" + i);
      await fsp.mkdir(sub);
      count += 1 + (await build(sub, depth - 1, width));
    }
  }
  return count;
}

async function countAll(dir: string): Promise<number> {
  let n = 0;
  const names = await fsp.readdir(dir);
  for (const name of names) {
    n++;
    const full = path.join(dir, name);
    const st = await fsp.stat(full);
    if (st.isDirectory()) n += await countAll(full);
  }
  return n;
}

async function exists(p: string): Promise<boolean> {
  try {
    await fsp.stat(p);
    return true;
  } catch (e) {
    return false;
  }
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-63-"));
  const tree = path.join(root, "tree");
  await fsp.mkdir(tree);
  console.log("built", await build(tree, 3, 2), await countAll(tree));
  // Delete a subtree
  await fsp.rm(path.join(tree, "sub0"), { recursive: true });
  console.log("after sub0", await countAll(tree), await exists(path.join(tree, "sub0")), await exists(path.join(tree, "sub1")));
  // A single file with recursive is also deleted
  await fsp.rm(path.join(tree, "file0.txt"), { recursive: true });
  console.log("after file0", await countAll(tree));
  // A regular file in the middle of the path: with force only "does not exist" is tolerated, ENOTDIR still errors (the sync version tolerates both)
  try {
    await fsp.rm(path.join(tree, "file1.txt", "below"), { recursive: true, force: true });
    console.log("rm under a file ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("rm under a file: " + err.code + " " + err.syscall + " " + err.message.split(root).join("<root>"));
  }
  console.log("file1 kept", await exists(path.join(tree, "file1.txt")));
  // A symlink pointing to a directory: delete only the link, not the directory it points to
  const link = path.join(root, "link");
  await fsp.symlink(path.join(tree, "sub1"), link);
  await fsp.rm(link, { recursive: true });
  console.log("link gone", await exists(link), "target kept", await exists(path.join(tree, "sub1", "file0.txt")));
  // Delete twice (second time with force)
  await fsp.rm(tree, { recursive: true, force: true });
  await fsp.rm(tree, { recursive: true, force: true });
  console.log("tree gone", await exists(tree), (await fsp.readdir(root)).length);
  // Deleting a nonexistent path without force: must report ENOENT
  try {
    await fsp.rm(path.join(root, "never"));
    console.log("rm never ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("rm never: " + err.code + " " + err.syscall);
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done", await exists(root));
}

main();
