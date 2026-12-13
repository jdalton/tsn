// Test fs/promises appendFile: all three argument forms append to the end of the file without overwriting earlier content.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-57-"));
  const log = path.join(root, "log.txt");
  await fsp.appendFile(log, "line one\n");
  await fsp.appendFile(log, "line two\n", "utf8");
  await fsp.appendFile(log, "line three\n", { encoding: "utf-8" });
  const text = await fsp.readFile(log, "utf8");
  console.log("lines", text.split("\n").length - 1);
  console.log("order kept", text.indexOf("line one") < text.indexOf("line two"));
  console.log("order kept 2", text.indexOf("line two") < text.indexOf("line three"));
  console.log("size", (await fsp.stat(log)).size);
  // writeFile overwrites, then appendFile writes at the end
  await fsp.writeFile(log, "reset");
  await fsp.appendFile(log, "!");
  await fsp.appendFile(log, "?");
  console.log(await fsp.readFile(log, "utf8"));
  // Nonexistent file: the first append creates it
  const fresh = path.join(root, "fresh.txt");
  await fsp.appendFile(fresh, "x");
  await fsp.appendFile(fresh, "y");
  console.log(await fsp.readFile(fresh, "utf8"), (await fsp.stat(fresh)).size);
  // Multi-byte content is measured in bytes
  const wide = path.join(root, "wide.txt");
  await fsp.appendFile(wide, "中");
  await fsp.appendFile(wide, "文");
  console.log(await fsp.readFile(wide, "utf8"), (await fsp.stat(wide)).size);
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
