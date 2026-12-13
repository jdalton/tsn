// Test mkdtemp / realpath / access: the temp directory is actually created, the name carries the prefix, and realpath gives the real path.
import * as fsp from "fs/promises";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const base = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-66-"));
  const prefix = path.join(base, "work-");
  const d1 = await fsp.mkdtemp(prefix);
  const d2 = await fsp.mkdtemp(prefix);
  console.log("d1 in base", d1.indexOf(base) === 0);
  console.log("d1 has prefix", d1.indexOf("work-") > 0);
  console.log("two dirs differ", d1 !== d2);
  console.log("both are dirs", (await fsp.stat(d1)).isDirectory(), (await fsp.stat(d2)).isDirectory());
  console.log("base holds two", (await fsp.readdir(base)).length);

  // The forms with encoding/options
  const d3 = await fsp.mkdtemp(prefix, "utf8");
  const d4 = await fsp.mkdtemp(prefix, { encoding: "utf8" });
  console.log("encoding forms", d3.indexOf("work-") > 0, d4.indexOf("work-") > 0);
  console.log("base holds four", (await fsp.readdir(base)).length);

  // realpath: if the temp directory is already the real path, both sides match; the test compares by basename
  const realBase = await fsp.realpath(base);
  const realD1 = await fsp.realpath(d1);
  console.log("realpath of the temp dir", realD1 === path.join(realBase, path.basename(d1)));
  console.log("realpath is absolute", realBase.length > 1);

  // access: existing paths pass, missing ones report ENOENT; the mode form also works
  const file = path.join(d1, "f.txt");
  await fsp.writeFile(file, "x");
  await fsp.access(file);
  await fsp.access(file, fs.constants.R_OK);
  await fsp.access(file, fs.constants.R_OK + fs.constants.W_OK);
  console.log("access passed", (await fsp.stat(file)).size);
  try {
    await fsp.access(path.join(d1, "gone.txt"));
    console.log("access gone ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("access gone: " + err.code + " " + err.syscall);
  }
  await fsp.rm(base, { recursive: true, force: true });
  console.log("done", (await fsp.access(base).then(() => "there").catch(() => "gone")) === "gone");
}

main();
