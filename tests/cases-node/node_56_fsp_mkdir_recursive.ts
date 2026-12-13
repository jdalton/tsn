// Test fs/promises mkdir: recursive multi-level creation, returning the topmost newly created level, EEXIST on re-creation, and the mode option.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

function codeOf(e: unknown): string {
  return (e as NodeJS.ErrnoException).code ?? "none";
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-56-"));
  // Create level by level: returns the topmost newly created level
  const deep = path.join(root, "a/b/c");
  const made = await fsp.mkdir(deep, { recursive: true });
  console.log("made is a path", made !== undefined);
  console.log("made is the top created one", made === path.join(root, "a"));
  console.log("c exists", (await fsp.stat(deep)).isDirectory());
  // Creating an existing directory recursively again: not an error, returns undefined
  const again = await fsp.mkdir(deep, { recursive: true });
  console.log("again is undefined", again === undefined);
  // Without recursive
  const one = path.join(root, "single");
  await fsp.mkdir(one);
  console.log("single exists", (await fsp.stat(one)).isDirectory());
  try {
    await fsp.mkdir(one);
    console.log("mkdir twice ok");
  } catch (e) {
    console.log("mkdir twice: " + codeOf(e));
  }
  // Parent directory does not exist and recursive was not given
  try {
    await fsp.mkdir(path.join(root, "no/such/parent"));
    console.log("nested ok");
  } catch (e) {
    console.log("nested: " + codeOf(e));
  }
  // mode option (without recursive, returns Promise<void>)
  const priv = path.join(root, "private");
  await fsp.mkdir(priv, { mode: 0o700 });
  console.log("private mode ok", (await fsp.stat(priv)).mode % 512 === 0o700);
  await fsp.mkdir(path.join(root, "deepmode/x/y"), { recursive: true, mode: 0o755 });
  console.log("deepmode mode ok", (await fsp.stat(path.join(root, "deepmode/x/y"))).mode % 512 === 0o755);
  // A regular file already exists on the path: recursive directory creation must error
  const file = path.join(root, "plain.txt");
  await fsp.writeFile(file, "x");
  try {
    await fsp.mkdir(path.join(file, "below"), { recursive: true });
    console.log("mkdir under file ok");
  } catch (e) {
    console.log("mkdir under file: " + codeOf(e));
  }
  await fsp.rm(root, { recursive: true, force: true });
  console.log("cleaned", (await fsp.readdir(root).then(() => "no").catch(() => "yes")));
}

main();
