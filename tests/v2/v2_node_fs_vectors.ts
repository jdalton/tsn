// Adapted from Node v24.22.2 test/parallel/test-fs-readv.js (THIRD_PARTY_NOTICES.md).
import { mkdtempSync, rmSync, readv, readvSync } from "node:fs";
import { open } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function main() {
  const dir = mkdtempSync(join(tmpdir(), "vectors-"));
  const file = await open(join(dir, "bytes"), "w+");
  try {
    const text = Buffer.from("é中🍎x");
    await file.write(text, 0, text.length, 0);
    const halves = [Buffer.alloc(4), Buffer.alloc(text.length - 4)];
    await new Promise<void>((resolve, reject) => {
      readv(file.fd, halves, 0, (e, n, v) => {
        if (e) return reject(e);
        console.log(n, v === halves, Buffer.concat(v).equals(text));
        resolve();
      });
    });
    for (const bad of [false, "bad", {}, [{}], ["bad"], null, undefined]) {
      try { readv(file.fd, bad as any, () => console.log("unexpected callback")); }
      catch (e: any) { console.log(e.name, e.code); }
      try { readv(bad as any, halves, () => console.log("unexpected callback")); }
      catch (e: any) { console.log(e.name, e.code); }
    }
    await file.truncate(0);
    const source = [Buffer.from("ab"), new Uint8Array([99, 100, 101])];
    const w = await file.writev(source, 0);
    console.log(w.bytesWritten, w.buffers === source, Object.getPrototypeOf(w) === null);
    const data = Buffer.alloc(8, 46);
    const views = [data.subarray(1, 3), Buffer.alloc(0), new DataView(data.buffer, data.byteOffset + 4, 3)];
    const r = await file.readv(views, 2);
    console.log(r.bytesRead, r.buffers === views, Object.getPrototypeOf(r) === null, data.toString());
    console.log(readvSync(file.fd, [data.subarray(0, 1), data.subarray(7)]), data.toString());
    await new Promise<void>((resolve, reject) => {
      readv(file.fd, views, (e, n, v) => {
        if (e) return reject(e);
        console.log(n, views === v, data.toString());
        resolve();
      });
    });
    console.log((await file.readv(views)).bytesRead, (await file.writev([])).bytesWritten);
    try { await file.readv(["bad"] as any); } catch (e: any) { console.log(e.code); }
  } finally {
    await file.close();
    rmSync(dir, { recursive: true });
  }
  try { await file.writev([]); } catch (e: any) { console.log(e.code, e.syscall); }
  try { await file.readv([]); } catch (e: any) { console.log(e.code, e.syscall); }
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
