// Test the flag / mode option forms of each function: w overwrites, a appends, wx exclusive-create reports EEXIST when it hits an existing file.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-75-"));
  const f = path.join(root, "log.txt");
  await fsp.writeFile(f, "one\n", { flag: "w" });
  await fsp.writeFile(f, "two\n", { flag: "a" });
  await fsp.writeFile(f, "three\n", { encoding: "utf8", flag: "a" });
  console.log(await fsp.readFile(f, { encoding: "utf8", flag: "r" }));
  console.log("lines", (await fsp.stat(f)).size);
  // Write again with w: the old content is gone
  await fsp.writeFile(f, "fresh\n", { encoding: "utf8", flag: "w" });
  console.log("after w", await fsp.readFile(f, "utf8"));
  // wx: if the file already exists, report EEXIST
  try {
    await fsp.writeFile(f, "nope\n", { flag: "wx" });
    console.log("wx ok");
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    console.log("wx on existing: " + err.code + " " + err.syscall);
  }
  const fresh = path.join(root, "new.txt");
  await fsp.writeFile(fresh, "created\n", { flag: "wx" });
  console.log("wx on new", await fsp.readFile(fresh, "utf8"));
  // appendFile options: mode only matters when creating
  const log = path.join(root, "app.txt");
  await fsp.appendFile(log, "a", { mode: 0o600 });
  await fsp.appendFile(log, "b", { encoding: "utf8", flag: "a" });
  console.log("appended", await fsp.readFile(log, "utf8"), (await fsp.stat(log)).mode % 512 === 0o600);
  // The encoding-only form
  await fsp.appendFile(log, "c", "utf-8");
  console.log("still", await fsp.readFile(log, "utf-8"));
  // Reading a nonexistent file with options: also reports ENOENT
  try {
    await fsp.readFile(path.join(root, "none.txt"), { encoding: "utf8" });
  } catch (e2) {
    const err = e2 as NodeJS.ErrnoException;
    console.log("missing: " + err.code + " " + err.syscall);
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
