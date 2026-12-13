// Test Promise.all reading and writing several files concurrently: write concurrently, then read concurrently, verifying content and total length one by one.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

let missingDir = "";

async function readMissing(): Promise<string> {
  return fsp.readFile(path.join(missingDir, "nope.txt"), "utf8");
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-62-"));
  const names: string[] = [];
  const writes: Promise<void>[] = [];
  for (let i = 0; i < 8; i++) {
    const name = "part-" + i + ".txt";
    names.push(name);
    writes.push(fsp.writeFile(path.join(root, name), "value-" + i + "\n"));
  }
  await Promise.all(writes);
  console.log("wrote", (await fsp.readdir(root)).length);

  const reads: Promise<string>[] = [];
  for (let i = 0; i < names.length; i++) {
    reads.push(fsp.readFile(path.join(root, names[i]), "utf8"));
  }
  const texts = await Promise.all(reads);
  let total = 0;
  let ok = 0;
  for (let i = 0; i < texts.length; i++) {
    total += texts[i].length;
    if (texts[i] === "value-" + i + "\n") ok++;
    console.log(i, texts[i].split("\n")[0]);
  }
  console.log("all matched", ok, "total chars", total);

  // Half write, half read: writes first, reads after, gathered in one Promise.all array
  const sizes = await Promise.all([
    fsp.stat(path.join(root, names[0])).then((s) => s.size),
    fsp.stat(path.join(root, names[7])).then((s) => s.size),
    fsp.appendFile(path.join(root, names[0]), "tail").then(() => 1),
  ]);
  console.log("sizes", sizes[0], sizes[1], sizes[2]);

  // If one inside fails, the whole Promise.all is rejected with that error
  missingDir = root;
  try {
    await Promise.all([fsp.readFile(path.join(root, names[1]), "utf8"), readMissing()]);
    console.log("all ok");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("all failed with " + err.code + " at " + err.syscall);
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("cleaned", (await fsp.readdir(root).then(() => "no").catch(() => "yes")));
}

main();
