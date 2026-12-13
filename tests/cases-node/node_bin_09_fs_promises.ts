// fs/promises and fs.promises: read into a Buffer, write bytes
import { readFile, writeFile, appendFile, mkdtemp, rm, stat } from "node:fs/promises";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function sha(data: Uint8Array): Promise<number> {
  let h = 2166136261;
  for (const b of data) h = Math.imul(h ^ b, 16777619) >>> 0;
  return h;
}
async function main(): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "tsn-bin-fsp-"));
  const file = join(dir, "blob");
  await writeFile(file, new Uint8Array([1, 2, 3, 250]));
  await appendFile(file, Buffer.from([4, 5]));
  const data = await readFile(file);
  console.log(data.length, data.join(","), data instanceof Buffer, (await stat(file)).size);
  console.log(await sha(data), await sha(await fs.promises.readFile(file)), await sha(new Uint8Array(0)));
  console.log(await readFile(file, "hex"), await readFile(file, "base64"), await readFile(file, { encoding: "hex" }));
  await fs.promises.writeFile(file, Buffer.from("text via buffer"));
  console.log(await readFile(file, "utf8"), (await readFile(file)).toString("utf8", 5, 8));
  await writeFile(file, new Float32Array([1.5]), { flag: "w" });
  console.log((await readFile(file)).join(","));
  // Write several files concurrently and read them back
  const names = ["a", "b", "c"];
  await Promise.all(names.map((n, i) => writeFile(join(dir, n), new Uint8Array(i + 1).fill(65 + i))));
  const contents = await Promise.all(names.map((n) => readFile(join(dir, n))));
  console.log(contents.map((c) => c.toString()).join("|"), Buffer.concat(contents).length);
  try {
    await readFile(join(dir, "nope"));
  } catch (e) {
    console.log((e as NodeJS.ErrnoException).code);
  }
  await rm(dir, { recursive: true });
  console.log(fs.existsSync(dir));
}
main().then(() => console.log("done"));
