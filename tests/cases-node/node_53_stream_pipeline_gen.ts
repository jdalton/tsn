import { pipeline } from "node:stream/promises";
import { createWriteStream, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function* chunks(): AsyncGenerator<Uint8Array> {
  yield Buffer.from("hello ");
  yield Buffer.from("world");
  yield Buffer.from("\n");
}

async function main(): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "tsn-stream-"));
  const file = join(dir, "out.txt");
  await pipeline(chunks(), createWriteStream(file));
  process.stdout.write(readFileSync(file, "utf8"));
  rmSync(dir, { recursive: true, force: true });
}

void main();
