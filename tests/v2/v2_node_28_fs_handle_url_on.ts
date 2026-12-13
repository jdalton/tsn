export {};
import { open } from "node:fs/promises";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { format } from "node:url";
import { EventEmitter, on } from "node:events";

async function main(): Promise<void> {
  const dir = mkdtempSync(tmpdir() + "/v2fh_");
  const p = dir + "/f";
  writeFileSync(p, "hello world");
  const fh = await open(p, "r+");
  const r = await fh.read(Buffer.alloc(5), 0, 5, 6);
  console.log(r.bytesRead, r.buffer.toString(), r);
  const r2 = await fh.read({ buffer: Buffer.alloc(3), position: 0 });
  console.log(r2.bytesRead, r2.buffer.toString());
  const w = await fh.write("HELLO", 0);
  console.log(w.bytesWritten, w.buffer);
  const w2 = await fh.write(Buffer.from("!!"), 0, 2, 11);
  console.log(w2.bytesWritten);
  console.log((await fh.stat()).size);
  let closed = 0;
  (fh as any).on("close", () => closed++);
  await fh.close();
  await fh.close();
  console.log("closed events", closed, fh.fd);
  try {
    await fh.read(Buffer.alloc(1), 0, 1, 0);
  } catch (e: any) {
    console.log(e.message, e.code, e.syscall);
  }
  try {
    await open(dir + "/missing");
  } catch (e: any) {
    console.log(e.code, e.syscall);
  }
  rmSync(dir, { recursive: true });

  const u = new URL("https://user:pw@example.com:8080/a/b?x=1#frag");
  console.log(format(u), format(u, { fragment: false, search: false, auth: false }));

  const ee = new EventEmitter();
  setTimeout(() => {
    ee.emit("x", 1);
    ee.emit("x", 2, "two");
    ee.emit("end");
  }, 1);
  for await (const args of on(ee, "x", { close: ["end"] })) console.log("ev", args);
  console.log("listeners", ee.listenerCount("x"), ee.listenerCount("error"));
}
main();
