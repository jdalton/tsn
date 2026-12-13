// Test cleanup in try/catch/finally: await also works in finally, ordering matches Node, and errors propagate outward.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function lineCount(dir: string): Promise<number> {
  const text = await fsp.readFile(path.join(dir, "in.txt"), "utf8");
  return text.split("\n").length - 1;
}

async function work(dir: string, rethrow: boolean): Promise<void> {
  try {
    console.log("lines", await lineCount(dir));
    try {
      await fsp.readFile(path.join(dir, "nope.txt"), "utf8");
      console.log("read nope ok");
    } catch (e1) {
      const err = e1 as NodeJS.ErrnoException;
      console.log("inner catch: " + err.code);
      if (rethrow) throw new Error("after " + err.code);
      console.log("inner recovered");
    }
  } catch (e2) {
    if (e2 instanceof Error) console.log("outer catch: " + e2.message);
  } finally {
    console.log("finally start");
    const names = await fsp.readdir(dir);
    console.log("finally sees", names.length);
    await fsp.writeFile(path.join(dir, "cleanup.txt"), "bye");
    console.log("finally wrote", (await fsp.stat(path.join(dir, "cleanup.txt"))).size);
  }
  console.log("after try");
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-68-"));
  const d1 = path.join(root, "one");
  await fsp.mkdir(d1);
  await fsp.writeFile(path.join(d1, "in.txt"), "a\nb\nc\n");
  await work(d1, false);
  const d2 = path.join(root, "two");
  await fsp.mkdir(d2);
  await fsp.writeFile(path.join(d2, "in.txt"), "x\n");
  await work(d2, true);
  console.log("entries one", (await fsp.readdir(d1)).sort().join(","));
  console.log("entries two", (await fsp.readdir(d2)).sort().join(","));

  // Delete in finally then rethrow: finally has already run before the outer catch
  const d3 = path.join(root, "three");
  await fsp.mkdir(d3);
  try {
    try {
      await fsp.writeFile(path.join(d3, "tmp.txt"), "tmp");
      throw new Error("bad");
    } finally {
      await fsp.rm(d3, { recursive: true, force: true });
      console.log("removed in finally", (await fsp.readdir(root)).length);
    }
  } catch (e3) {
    if (e3 instanceof Error) console.log("caught: " + e3.message);
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
