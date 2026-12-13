// Test errors propagating across several async layers: the innermost fails, a middle layer cleans up with finally, and the outermost catches the code.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

let root = "";

async function readOne(dir: string, name: string): Promise<number> {
  const text = await fsp.readFile(path.join(dir, name), "utf8");
  if (text.length === 0) throw new Error("empty file: " + name);
  return text.length;
}

async function readMany(dir: string, names: string[]): Promise<number> {
  let total = 0;
  for (const name of names) {
    total += await readOne(dir, name);
    console.log("read", name, total);
  }
  return total;
}

async function run(dir: string, names: string[]): Promise<void> {
  let temp = "";
  try {
    temp = path.join(dir, "temp-" + names.length);
    await fsp.mkdir(temp);
    await readMany(temp, names);
    console.log("all read");
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    const msg = e1 instanceof Error ? e1.message.split(root).join("<root>") : "not an error";
    console.log("caught " + err.code + " syscall=" + err.syscall + " msg=" + msg);
  } finally {
    if (temp !== "") {
      const names2 = await fsp.readdir(temp);
      console.log("cleaning", names2.length);
      await fsp.rm(temp, { recursive: true, force: true });
    }
    console.log("finally done");
  }
}

async function main(): Promise<void> {
  root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-74-"));
  // Prepare the files first: a and b have content, c is empty, d does not exist
  await fsp.writeFile(path.join(root, "a.txt"), "aaa");
  await fsp.writeFile(path.join(root, "b.txt"), "bbbb");
  await fsp.writeFile(path.join(root, "c.txt"), "");
  console.log("== ok case");
  await run(root, ["a.txt", "b.txt"]);
  console.log("== empty file");
  await run(root, ["a.txt", "c.txt", "b.txt"]);
  console.log("== missing file");
  await run(root, ["a.txt", "d.txt"]);
  console.log("== missing at once");
  await run(root, ["zz.txt"]);
  console.log("root entries", (await fsp.readdir(root)).sort().join(","));
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
