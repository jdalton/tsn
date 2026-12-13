// Readable.fromWeb(network response body) written to a file through stream/promises' pipeline, then read back: the shape of pi's download tool.
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createWriteStream, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const res = await fetch(base + "/status/200?body=hello-from-web");
  const dir = mkdtempSync(join(tmpdir(), "tsn-web-"));
  const file = join(dir, "out.txt");
  await pipeline(Readable.fromWeb(res.body as any), createWriteStream(file));
  process.stdout.write(readFileSync(file, "utf8"));
  rmSync(dir, { recursive: true, force: true });
}

main();
