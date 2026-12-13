// Test a full workflow: build a directory tree, write each section concurrently, read back and summarize into a report, then delete it all in finally.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

const sections = ["north", "south", "east", "west", "center"];

async function buildTree(root: string): Promise<number> {
  let count = 0;
  for (let i = 0; i < sections.length; i++) {
    const dir = path.join(root, "data", sections[i]);
    await fsp.mkdir(dir, { recursive: true });
    const lines = ["day,total"];
    for (let d = 1; d <= 3; d++) {
      lines.push(d + "," + (i + 1) * d * 10);
    }
    await fsp.writeFile(path.join(dir, "daily.csv"), lines.join("\n") + "\n");
    count++;
  }
  await fsp.writeFile(path.join(root, "data", "README.txt"), "sections: " + sections.join(" ") + "\n");
  return count;
}

async function collect(root: string): Promise<number> {
  const dirs = await fsp.readdir(path.join(root, "data"), { withFileTypes: true });
  const totals: string[] = [];
  const tasks: Promise<string>[] = [];
  for (const d of dirs) {
    if (d.isDirectory()) tasks.push(fsp.readFile(path.join(root, "data", d.name, "daily.csv"), "utf8"));
  }
  const texts = await Promise.all(tasks);
  let grand = 0;
  for (let i = 0; i < texts.length; i++) {
    const rows = texts[i].split("\n");
    let sum = 0;
    for (let r = 1; r < rows.length; r++) {
      if (rows[r].length === 0) continue;
      sum += Number(rows[r].split(",")[1]);
    }
    grand += sum;
    totals.push(dirs[i + 1].name + "=" + sum);
  }
  console.log(totals.join(" "));
  return grand;
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-76-"));
  let ok = false;
  try {
    console.log("built", await buildTree(root));
    const grand = await collect(root);
    console.log("grand total", grand);
    const st = await fsp.stat(path.join(root, "data", "README.txt"));
    console.log("readme bytes", st.size);
    console.log("readme", (await fsp.readFile(path.join(root, "data", "README.txt"), "utf8")).split("\n")[0]);
    console.log("dirs", (await fsp.readdir(path.join(root, "data"), { withFileTypes: true })).length);
    // Copy the report and confirm the copy has the same content
    await fsp.copyFile(path.join(root, "data", "north", "daily.csv"), path.join(root, "north-backup.csv"));
    const a = await fsp.readFile(path.join(root, "data", "north", "daily.csv"), "utf8");
    const b = await fsp.readFile(path.join(root, "north-backup.csv"), "utf8");
    console.log("backup identical", a === b, b.split("\n").length - 1);
    ok = true;
  } catch (e1) {
    const err = e1 as NodeJS.ErrnoException;
    console.log("failed: " + err.code);
  } finally {
    await fsp.rm(root, { recursive: true, force: true });
    console.log("cleanup", (await fsp.readdir(root).then((n) => n.length).catch(() => -1)) === -1);
  }
  console.log("ok", ok);
}

main();
