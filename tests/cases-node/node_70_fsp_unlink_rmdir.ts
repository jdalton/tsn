// Test unlink and rmdir: delete a file, delete an empty directory, rmdir reports ENOTEMPTY on a non-empty directory, and deleting a nonexistent one reports ENOENT.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function exists(p: string): Promise<boolean> {
  try {
    await fsp.lstat(p);
    return true;
  } catch (e) {
    return false;
  }
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-70-"));
  const file = path.join(root, "one.txt");
  await fsp.writeFile(file, "one");
  await fsp.unlink(file);
  console.log("file gone", await exists(file), (await fsp.readdir(root)).length);
  // Empty directory: rmdir can delete it
  const empty = path.join(root, "empty");
  await fsp.mkdir(empty);
  await fsp.rmdir(empty);
  console.log("dir gone", await exists(empty));
  // Non-empty directory: ENOTEMPTY
  const full = path.join(root, "full");
  await fsp.mkdir(full);
  await fsp.writeFile(path.join(full, "keep.txt"), "keep");
  try {
    await fsp.rmdir(full);
    console.log("rmdir non-empty ok");
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    console.log("rmdir non-empty: " + err.code + " " + err.syscall);
  }
  console.log("still there", (await fsp.readdir(full)).length);
  // Deleting a directory with unlink: reports EPERM or EISDIR; here we only check whether it errored
  try {
    await fsp.unlink(full);
    console.log("unlink dir ok");
  } catch (e2) {
    const err = e2 as NodeJS.ErrnoException;
    console.log("unlink dir reported " + err.syscall + " path=" + (err.path === full));
  }
  // Nonexistent
  try {
    await fsp.unlink(path.join(root, "none.txt"));
  } catch (e3) {
    const err = e3 as NodeJS.ErrnoException;
    console.log("unlink missing: " + err.code + " " + err.syscall);
  }
  try {
    await fsp.rmdir(path.join(root, "none"));
  } catch (e4) {
    const err = e4 as NodeJS.ErrnoException;
    console.log("rmdir missing: " + err.code + " " + err.syscall);
  }
  // After deletion the directory is empty
  await fsp.unlink(path.join(full, "keep.txt"));
  await fsp.rmdir(full);
  console.log("root empty", (await fsp.readdir(root)).length);
  await fsp.rmdir(root);
  console.log("all done", await exists(root));
}

main();
