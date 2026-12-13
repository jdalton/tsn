// Test rename and copyFile: rename overwrites the old file, copy preserves content, and COPYFILE_EXCL reports EEXIST when it hits an existing file.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-64-"));
  const from = path.join(root, "from.txt");
  const to = path.join(root, "to.txt");
  await fsp.writeFile(from, "content of from");
  await fsp.writeFile(to, "old content that must go away");
  await fsp.rename(from, to);
  console.log("renamed", await fsp.readFile(to, "utf8"), (await fsp.stat(to)).size);
  console.log("from gone", await fsp.readdir(root).then((n) => n.length));

  // Rename into another directory
  const dir = path.join(root, "dir");
  await fsp.mkdir(dir);
  await fsp.rename(to, path.join(dir, "moved.txt"));
  console.log("moved", (await fsp.readdir(dir)).length, (await fsp.stat(path.join(dir, "moved.txt"))).size);

  // Copy
  const src = path.join(dir, "moved.txt");
  const copy = path.join(root, "copy.txt");
  await fsp.copyFile(src, copy);
  console.log("copied", (await fsp.readFile(copy, "utf8")) === "content of from", (await fsp.stat(copy)).size);
  // Copy again: overwrite
  await fsp.writeFile(copy, "x");
  await fsp.copyFile(src, copy);
  console.log("overwritten", (await fsp.stat(copy)).size);

  // COPYFILE_EXCL: if the target already exists, report EEXIST
  try {
    await fsp.copyFile(src, copy, 1);
    console.log("excl ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("excl: " + err.code + " " + err.syscall + " " + err.message.split(root).join("<root>"));
  }
  // Source and target are the same file: do nothing
  await fsp.copyFile(src, src);
  console.log("same file", (await fsp.stat(src)).size);
  // Source does not exist
  try {
    await fsp.copyFile(path.join(root, "none.txt"), path.join(root, "none2.txt"));
    console.log("missing src ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("missing src: " + err.code + " " + err.syscall);
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done", (await fsp.readdir(root).then(() => "no").catch(() => "yes")));
}

main();
