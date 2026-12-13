// Test the errors fs/promises functions reject with when a file does not exist: message, code, errno, syscall, and path all match Node.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

let root = "";

function errnoOf(e: unknown): NodeJS.ErrnoException | undefined {
  if (!(e instanceof Error)) return undefined;
  return e as NodeJS.ErrnoException;
}

// One full line: print message and several fields (replace the temp directory in the path with <root>).
function report(what: string, e: unknown): void {
  const err = errnoOf(e);
  if (err === undefined) {
    console.log(what, "not an error");
    return;
  }
  console.log(what + ": " + err.message.split(root).join("<root>"));
  const p = err.path === undefined ? "none" : err.path.split(root).join("<root>");
  console.log("  name=" + err.name + " code=" + err.code + " errno=" + err.errno + " syscall=" + err.syscall + " path=" + p);
}

// Only the fields: mkdtemp's error carries a random directory name (Node's promises version writes the name it tried), so byte-for-byte comparison is impossible.
function reportCode(what: string, e: unknown): void {
  const err = errnoOf(e);
  if (err === undefined) {
    console.log(what, "not an error");
    return;
  }
  console.log(what + ": code=" + err.code + " errno=" + err.errno + " syscall=" + err.syscall);
}

async function main(): Promise<void> {
  root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-60-"));
  const missing = path.join(root, "missing.txt");
  try { await fsp.readFile(missing, "utf8"); } catch (e) { report("read", e); }
  try { await fsp.writeFile(path.join(root, "no/dir/f.txt"), "x"); } catch (e) { report("write", e); }
  try { await fsp.appendFile(path.join(root, "no/dir/f.txt"), "x"); } catch (e) { report("append", e); }
  try { await fsp.stat(missing); } catch (e) { report("stat", e); }
  try { await fsp.lstat(missing); } catch (e) { report("lstat", e); }
  try { await fsp.readdir(missing); } catch (e) { report("readdir", e); }
  try { await fsp.unlink(missing); } catch (e) { report("unlink", e); }
  try { await fsp.rm(missing); } catch (e) { report("rm", e); }
  try { await fsp.rmdir(missing); } catch (e) { report("rmdir", e); }
  try { await fsp.rename(missing, missing + ".new"); } catch (e) { report("rename", e); }
  try { await fsp.copyFile(missing, missing + ".copy"); } catch (e) { report("copy", e); }
  try { await fsp.access(missing); } catch (e) { report("access", e); }
  try { await fsp.readlink(missing); } catch (e) { report("readlink", e); }
  try { await fsp.chmod(missing, 0o644); } catch (e) { report("chmod", e); }
  try { await fsp.mkdir(path.join(root, "no/such/dir")); } catch (e) { report("mkdir", e); }
  try { await fsp.realpath(missing); } catch (e) { report("realpath", e); }
  try { await fsp.mkdtemp(path.join(root, "no/dir/pre-")); } catch (e) { reportCode("mkdtemp", e); }
  // rmdir on a non-empty directory: Node reports ENOTEMPTY
  const busy = path.join(root, "busy");
  await fsp.mkdir(busy);
  await fsp.writeFile(path.join(busy, "keep.txt"), "keep");
  try { await fsp.rmdir(busy); } catch (e) { report("rmdir busy", e); }
  console.log("root still has 1 entry", (await fsp.readdir(root)).length === 1);
  await fsp.rm(root, { recursive: true });
  try {
    await fsp.readdir(root);
    console.log("still there");
  } catch (e) {
    const err = errnoOf(e);
    console.log("cleaned: " + (err === undefined ? "none" : err.code));
  }
}

main();
