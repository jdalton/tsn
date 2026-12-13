// Test fs.promises.xxx taken from the fs module: same implementation as "fs/promises", and mixing with sync functions works normally.
import * as fs from "fs";
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fs.promises.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-72-"));
  const file = path.join(root, "note.txt");
  await fs.promises.writeFile(file, "hello\n");
  await fs.promises.appendFile(file, "world\n", "utf8");
  console.log(await fs.promises.readFile(file, "utf8"));
  console.log("size", (await fs.promises.stat(file)).size);
  // Write synchronously, read back asynchronously
  const syncFile = path.join(root, "sync.txt");
  fs.writeFileSync(syncFile, "written synchronously");
  console.log(await fs.promises.readFile(syncFile, "utf8"));
  // Write asynchronously, read back synchronously
  const backFile = path.join(root, "back.txt");
  await fs.promises.writeFile(backFile, "written asynchronously");
  console.log(fs.readFileSync(backFile, "utf8"));
  // Directory
  await fs.promises.mkdir(path.join(root, "a/b/c"), { recursive: true });
  const made = await fs.promises.mkdir(path.join(root, "a/b/d"), { recursive: true });
  console.log("made is undefined", made === undefined);
  const names = await fs.promises.readdir(path.join(root, "a/b"));
  console.log("names", names.sort().join(","));
  const types = await fs.promises.readdir(root, { withFileTypes: true });
  let dirs = 0;
  for (const t of types) {
    if (t.isDirectory()) dirs++;
  }
  console.log("entries", types.length, "dirs", dirs);
  // Symlinks and real paths
  await fs.promises.symlink("note.txt", path.join(root, "link"));
  console.log("readlink", (await fs.promises.readlink(path.join(root, "link"))) === "note.txt");
  console.log("via link", (await fs.promises.readFile(path.join(root, "link"), "utf8")).split("\n").length);
  console.log("realpath ok", (await fs.promises.realpath(path.join(root, "link"))).length > 0);
  // Permissions and availability
  await fs.promises.chmod(file, 0o600);
  console.log("mode 600", (await fs.promises.stat(file)).mode % 512 === 0o600);
  await fs.promises.access(file, fs.constants.R_OK);
  await fs.promises.access(file, fsp.constants.R_OK);
  console.log("access ok");
  console.log("constants same", fsp.constants.F_OK === fs.constants.F_OK, fsp.constants.R_OK === fs.constants.R_OK);
  console.log("copyfile excl same", fsp.constants.COPYFILE_EXCL === fs.constants.COPYFILE_EXCL);
  // Copy, rename, delete
  await fs.promises.copyFile(file, path.join(root, "copy.txt"));
  await fs.promises.rename(path.join(root, "copy.txt"), path.join(root, "moved.txt"));
  console.log("moved", (await fs.promises.stat(path.join(root, "moved.txt"))).size);
  await fs.promises.unlink(path.join(root, "moved.txt"));
  console.log("unlinked", fs.existsSync(path.join(root, "moved.txt")));
  // On error, you get the same error
  try {
    await fs.promises.readFile(path.join(root, "none.txt"), "utf8");
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    console.log("missing: " + err.code + " " + err.syscall + " " + err.message.split(root).join("<root>"));
  }
  await fs.promises.rm(root, { recursive: true, force: true });
  console.log("cleaned", fs.existsSync(root));
}

main();
