import * as fs from "node:fs";
import * as fsp from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
// fs.createReadStream with a range (start / end, inclusive) and FileHandle.createReadStream (pi's read tool:
// `handle.createReadStream({ end, autoClose: false })` iterated with for await)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "v2range-"));
const file = path.join(dir, "f.txt");
fs.writeFileSync(file, "0123456789abcdef");

function collect(opts: object): Promise<string> {
  return new Promise((resolve, reject) => {
    const s = fs.createReadStream(file, opts);
    const parts: string[] = [];
    s.on("data", (c) => parts.push(String(c)));
    s.on("end", () => resolve(parts.join("|") + ` (bytesRead ${s.bytesRead})`));
    s.on("error", reject);
  });
}

async function main(): Promise<void> {
  console.log(await collect({ start: 2, end: 5 }));
  console.log(await collect({ end: 3 }));
  console.log(await collect({ start: 10 }));
  console.log(await collect({ start: 3, end: 9, highWaterMark: 3 }));
  console.log(await collect({ start: 4, end: 4 }));
  console.log(await collect({ start: 100 }));
  const s = fs.createReadStream(file, { start: 1, end: 2 });
  console.log((s as unknown as { start: number; end: number }).start, (s as unknown as { end: number }).end);
  s.destroy();
  for (const bad of [{ start: -1 }, { start: 1.5 }, { start: "1" }, { start: 5, end: 2 }, { end: -2 }]) {
    try {
      fs.createReadStream(file, bad as object);
      console.log("no error", bad);
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      console.log(err.name, err.code, err.message);
    }
  }
  // FileHandle.createReadStream
  const h = await fsp.open(file, "r");
  const st = await h.stat();
  const chunks: string[] = [];
  for await (const c of h.createReadStream({ end: st.size - 1 - 6, autoClose: false })) chunks.push(String(c));
  console.log(chunks.join(""), h.fd > 0);
  await h.close();
  const h2 = await fsp.open(file, "r");
  let text = "";
  const rs = h2.createReadStream({ encoding: "utf8", start: 6 });
  rs.on("data", (c) => (text += c));
  await new Promise<void>((r) => rs.on("close", () => r()));
  console.log(text);
  await h2.close();
  console.log("closed twice ok");
  fs.rmSync(dir, { recursive: true });
}
main();
