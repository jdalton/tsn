// Test by-name imports and the "node:" prefix: both forms behave like a namespace import.
import { access, appendFile, mkdir, mkdtemp, readdir, readFile, rm, stat, unlink, writeFile } from "node:fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await mkdtemp(path.join(os.tmpdir(), "tsn-fsp-77-"));
  const file = path.join(root, "note.txt");
  await writeFile(file, "one\n");
  await appendFile(file, "two\n", "utf8");
  console.log(await readFile(file, "utf8"));
  console.log("size", (await stat(file)).size);
  console.log("is file", (await stat(file)).isFile());
  await access(file);
  console.log("access ok");
  // Directory
  await mkdir(path.join(root, "sub/deeper"), { recursive: true });
  await writeFile(path.join(root, "sub", "a.txt"), "a");
  console.log("list", (await readdir(root)).sort().join(","));
  console.log("sub", (await readdir(path.join(root, "sub"), { withFileTypes: true })).length);
  // The file-option forms
  await writeFile(file, "with options", { encoding: "utf8" });
  console.log(await readFile(file, { encoding: "utf8" }));
  // Delete a file
  await unlink(file);
  console.log("entries", (await readdir(root)).sort().join(","));
  // Nonexistent file: report ENOENT
  try {
    await readFile(path.join(root, "gone.txt"), "utf8");
    console.log("gone read ok");
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    console.log("gone read: " + err.code + " " + err.syscall);
  }
  await writeFile(path.join(root, "sub", "b.txt"), "b");
  console.log("sub now", (await readdir(path.join(root, "sub"))).length);
  await writeFile(path.join(root, "last.txt"), "last");
  console.log("root count", (await readdir(root)).length);
  // Wrap up: delete everything
  await rm(root, { recursive: true, force: true });
  try {
    await readdir(root);
    console.log("still there");
  } catch (e2) {
    const err = e2 as NodeJS.ErrnoException;
    console.log("cleaned: " + err.code);
  }
}

main();
