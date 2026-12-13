// pi's session-file reading usage: fs.createReadStream plus readline, reading line by line with for await; when the file doesn't exist the stream emits "error".
import { createReadStream, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createInterface } from "node:readline";

async function main(): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "tsn-rl-"));
  const file = join(dir, "session.jsonl");
  let text = "";
  for (let i = 0; i < 2000; i++) text += JSON.stringify({ type: i === 0 ? "session" : "msg", n: i, text: "héllo wörld " + i }) + "\n";
  text += '{"type":"tail","n":-1}';
  writeFileSync(file, text);
  const stream = createReadStream(file, { encoding: "utf8" });
  const rl = createInterface({ input: stream, crlfDelay: Infinity });
  let count = 0;
  let sum = 0;
  let last = "";
  for await (const line of rl) {
    const entry = JSON.parse(line) as { type: string; n: number };
    count++;
    sum += entry.n;
    last = entry.type;
  }
  console.log(count, sum, last);

  const missing = createReadStream(join(dir, "nope.txt"));
  missing.on("error", (e: NodeJS.ErrnoException) => console.log("error", e.code, e.syscall, e.message.startsWith("ENOENT: no such file or directory, open")));
  missing.on("close", () => {
    console.log("closed");
    rmSync(dir, { recursive: true });
  });
}
main();
