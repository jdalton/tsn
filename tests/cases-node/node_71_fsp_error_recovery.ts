// Test that work can continue after an error: first read fails, then a retry succeeds; the error only affects that one call.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function readWithRetry(file: string, tries: number): Promise<string> {
  let last = "none";
  for (let i = 0; i < tries; i++) {
    try {
      const text = await fsp.readFile(file, "utf8");
      console.log("read on try " + (i + 1) + " ok");
      return text;
    } catch (e1) {
      const err = e1 as NodeJS.ErrnoException;
      last = err.code ?? "none";
      console.log("read on try " + (i + 1) + " failed " + last);
    }
  }
  return "gave up after " + last;
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-71-"));
  const file = path.join(root, "late.txt");
  // All three fail
  console.log(await readWithRetry(file, 3));
  // Once the file appears, a single read gets it
  await fsp.writeFile(file, "arrived");
  console.log(await readWithRetry(file, 3));
  // One failure does not affect later calls
  const other = path.join(root, "other.txt");
  await fsp.writeFile(other, "other");
  try {
    await fsp.readFile(path.join(root, "gone.txt"), "utf8");
  } catch (e2) {
    const err = e2 as NodeJS.ErrnoException;
    console.log("gone: " + err.code);
  }
  console.log("still works", await fsp.readFile(other, "utf8"));
  // After catching with catch, keep writing: the earlier content is still there
  await fsp.appendFile(other, "-more");
  console.log("appended", await fsp.readFile(other, "utf8"));
  // Catch the error with then's second argument
  const rejected = await fsp.readFile(path.join(root, "nope.txt"), "utf8").then(
    (text) => "got " + text,
    (e3: unknown) => {
      const err = e3 as NodeJS.ErrnoException;
      return "caught " + err.code;
    },
  );
  console.log(rejected);
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
