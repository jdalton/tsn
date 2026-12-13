// Test chmod: after changing permission bits, the mode read back by stat follows suit, for directories too; changing a nonexistent path reports ENOENT.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-67-"));
  const file = path.join(root, "k.txt");
  await fsp.writeFile(file, "secret");
  await fsp.chmod(file, 0o600);
  console.log("600", (await fsp.stat(file)).mode % 512 === 0o600);
  await fsp.chmod(file, 0o444);
  console.log("444", (await fsp.stat(file)).mode % 512 === 0o444);
  await fsp.chmod(file, 0o644);
  console.log("644", (await fsp.stat(file)).mode % 512 === 0o644);
  // Content is unaffected
  console.log("content", await fsp.readFile(file, "utf8"));
  // Directory
  const dir = path.join(root, "priv");
  await fsp.mkdir(dir);
  await fsp.chmod(dir, 0o700);
  console.log("dir 700", (await fsp.stat(dir)).mode % 512 === 0o700, (await fsp.lstat(dir)).isDirectory());
  await fsp.chmod(dir, 0o755);
  console.log("dir 755", (await fsp.stat(dir)).mode % 512 === 0o755);
  // writeFile's mode only affects the creation itself
  const fresh = path.join(root, "fresh.txt");
  await fsp.writeFile(fresh, "x", { mode: 0o600 });
  console.log("write mode", (await fsp.stat(fresh)).mode % 512 === 0o600);
  await fsp.writeFile(fresh, "y");
  console.log("still 600", (await fsp.stat(fresh)).mode % 512 === 0o600);
  // Nonexistent path
  try {
    await fsp.chmod(path.join(root, "none.txt"), 0o600);
    console.log("chmod missing ok");
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    console.log("chmod missing: " + err.code + " " + err.syscall + " " + err.message.split(root).join("<root>"));
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
