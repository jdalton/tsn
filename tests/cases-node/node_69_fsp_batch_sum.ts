// Test that serial and concurrent reads give the same result: 12 files written concurrently, then read back and summed with Promise.all and a for loop.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-69-"));
  const names: string[] = [];
  for (let i = 0; i < 12; i++) {
    const name = "row-" + String(i).padStart(2, "0") + ".csv";
    names.push(name);
    await fsp.writeFile(path.join(root, name), "id,value\n" + i + "," + i * 3 + "\n");
  }
  // Serial
  let serial = 0;
  let serialRows = 0;
  for (const name of names) {
    const text = await fsp.readFile(path.join(root, name), "utf8");
    const rows = text.split("\n");
    serialRows += rows.length - 2;
    const cells = rows[1].split(",");
    serial += Number(cells[1]);
  }
  console.log("serial", serial, serialRows);
  // Concurrent
  const tasks: Promise<string>[] = [];
  for (const name of names) tasks.push(fsp.readFile(path.join(root, name), "utf8"));
  const texts = await Promise.all(tasks);
  let parallel = 0;
  let parallelRows = 0;
  for (let i = 0; i < texts.length; i++) {
    const rows = texts[i].split("\n");
    parallelRows += rows.length - 2;
    parallel += Number(rows[1].split(",")[1]);
  }
  console.log("parallel", parallel, parallelRows);
  console.log("same result", serial === parallel && serialRows === parallelRows);
  // The sum of the per-file stat sizes equals the total character count (all ASCII)
  let sizes = 0;
  for (const name of names) sizes += (await fsp.stat(path.join(root, name))).size;
  let chars = 0;
  for (const text of texts) chars += text.length;
  console.log("bytes equal chars", sizes === chars, sizes);
  // Batch reads of two at a time
  let batched = 0;
  for (let i = 0; i < names.length; i += 2) {
    const pair = await Promise.all([fsp.readFile(path.join(root, names[i]), "utf8"), fsp.readFile(path.join(root, names[i + 1]), "utf8")]);
    batched += pair[0].length + pair[1].length;
  }
  console.log("batched equals all", batched === sizes);
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done", (await fsp.readdir(root).then((n) => n.length).catch(() => -1)) === -1);
}

main();
