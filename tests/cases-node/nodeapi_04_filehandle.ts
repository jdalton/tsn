// fs/promises: FileHandle beyond open/read/write/stat/close — writeFile / appendFile / readFile with an encoding, datasync, sync,
// truncate, utimes, chmod, and the errors of a handle that is already closed or was opened read-only.
// A handle writes at its current position (FileHandle.writeFile does not truncate), which is why the file below has holes after a
// truncate and then an append.
import { open, readFile, rm, stat } from "node:fs/promises";
import { mkdtempSync } from "node:fs";
import * as fsp from "node:fs/promises";
import { promises as fsPromises } from "node:fs";
import { tmpdir } from "node:os";

async function main(): Promise<void> {
  const dir = mkdtempSync(tmpdir() + "/nodeapi_fh_");
  const p = dir + "/f.txt";
  const fh = await open(p, "w+");
  console.log("fd is a number:", typeof fh.fd === "number");
  await fh.writeFile("hello ");
  await fh.writeFile(Buffer.from("bytes "));
  await fh.writeFile("latin ", { encoding: "latin1" });
  await fh.writeFile(Buffer.from("bytes!"), { encoding: "utf8" });
  await fh.sync();
  await fh.datasync();
  await fh.close();
  console.log("content:", JSON.stringify(await readFile(p, "utf8")));

  // a second handle: read at a position, read the rest, truncate, touch times, chmod
  const r = await open(p, "r+");
  const buf = Buffer.alloc(5);
  const res = await r.read(buf, 0, 5, 0);
  console.log("read:", res.bytesRead, JSON.stringify(buf.toString("utf8")));
  console.log("readFile:", JSON.stringify(await r.readFile("utf8")));
  await r.truncate(3);
  const st = await r.stat();
  console.log("after truncate:", st.size, st.isFile());
  await r.utimes(1700000000, 1700000100);
  const st2 = await r.stat();
  console.log("mtime:", st2.mtimeMs);
  await r.chmod(0o600);
  const st3 = await r.stat();
  console.log("mode:", (st3.mode % 4096).toString(8));
  // appending through a handle writes at its current position (25 = the length before the truncate), so the gap is filled with NULs
  await r.appendFile("!!!");
  await r.close();
  const st4 = await stat(p);
  const text = await readFile(p, "utf8");
  console.log("final size:", st4.size, "nul count:", text.split("\u0000").length - 1, "tail:", JSON.stringify(text.slice(-3)));

  // errors: a closed handle, and a handle opened read-only cannot be truncated
  try {
    await r.writeFile("x");
  } catch (e) {
    console.log("write on a closed handle:", (e as Error).message);
  }
  const ro = await open(p, "r");
  try {
    await ro.truncate(1);
  } catch (e) {
    console.log("truncate a read-only handle:", (e as Error).message);
  }
  await ro.close();

  // the same functions through the module's own namespace, and through fs.promises
  const viaNamespace = await fsp.open(p, "r");
  console.log("namespace readFile:", JSON.stringify(await viaNamespace.readFile("utf8")).slice(0, 12) + "…");
  await viaNamespace.close();
  const viaPromises = await fsPromises.open(p, "r");
  console.log("fs.promises stat size:", (await viaPromises.stat()).size);
  await viaPromises.close();
  await rm(dir, { recursive: true, force: true });
}
main();
