import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createWriteStream, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function main(): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "tsn-stream-"));
  const dst = join(dir, "out.txt");
  await pipeline(Readable.from([Buffer.from("from "), Buffer.from("chunks\n")]), createWriteStream(dst));
  process.stdout.write(readFileSync(dst, "utf8"));
  rmSync(dir, { recursive: true, force: true });
}

void main();
