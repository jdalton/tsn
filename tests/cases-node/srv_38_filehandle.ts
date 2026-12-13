// stat, short-write loop, double close, and the open errors.
import { constants, mkdtempSync, rmSync } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

async function writeFully(fh: FileHandle, chunk: Uint8Array): Promise<void> {
  let offset = 0;
  while (offset < chunk.length) {
    const { bytesWritten } = await fh.write(chunk, offset, chunk.length - offset);
    offset += bytesWritten;
  }
}

async function readExactly(fh: FileHandle, position: number, length: number): Promise<Buffer> {
  const buffer = Buffer.alloc(length);
  let offset = 0;
  while (offset < length) {
    const { bytesRead } = await fh.read(buffer, offset, length - offset, position + offset);
    if (bytesRead === 0) throw new Error(`short read at ${position + offset}`);
    offset += bytesRead;
  }
  return buffer;
}

async function main(): Promise<void> {
  const io: { open: (target: string) => Promise<FileHandle> } = { open: (target) => open(target, "wx", 0o644) };
  const dir = mkdtempSync(path.join(os.tmpdir(), "tsn-fh-"));
  const f = path.join(dir, "data.bin");
  const w = await io.open(f);
  await writeFully(w, new TextEncoder().encode("hello, file handle world"));
  await w.close();
  const h = await open(f, constants.O_RDONLY | constants.O_NOFOLLOW);
  const info = await h.stat();
  console.log(info.size, info.isFile());
  console.log((await readExactly(h, 7, 4)).toString("utf8"), (await readExactly(h, 0, 5)).toString("hex"));
  try {
    await readExactly(h, 20, 10);
  } catch (e) {
    console.log((e as Error).message);
  }
  await h.close();
  await h.close();
  try {
    await h.stat();
  } catch (e) {
    console.log((e as NodeJS.ErrnoException).code, (e as Error).message);
  }
  for (const p of [path.join(dir, "missing"), f]) {
    try {
      const x = p === f ? await open(p, "wx") : await open(p);
      await x.close();
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      console.log(err.code, err.syscall, err.message.replace(dir, "<dir>"));
    }
  }
  const r = await open(f, "r+");
  await r.truncate(5);
  console.log((await r.readFile()).toString("utf8"));
  await r.close();
  rmSync(dir, { recursive: true, force: true });
}

void main();
