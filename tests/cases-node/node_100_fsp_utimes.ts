// Test fs.promises.utimes / the utimes of the fs/promises module: it shares the same implementation as the sync version, and errors match too.
import * as fs from "fs";
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-utimes-"));
  const f = path.join(root, "note.txt");
  await fsp.writeFile(f, "hello\n");
  await fsp.utimes(f, 11, 22);
  console.log("fsp", (await fsp.stat(f)).atimeMs, (await fsp.stat(f)).mtimeMs);
  await fsp.utimes(f, new Date(3000), "4.5");
  console.log("mixed", (await fsp.stat(f)).atimeMs, (await fsp.stat(f)).mtimeMs);
  // fs.promises.utimes is the same implementation
  await fs.promises.utimes(f, 500, 600);
  console.log("member", (await fsp.stat(f)).atimeMs, (await fsp.stat(f)).mtimeMs);
  try {
    await fsp.utimes(path.join(root, "none"), 1, 2);
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("enoent", err.code, err.syscall, err.message.split(root).join("<root>"));
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("cleaned", fs.existsSync(root));
}

main();
