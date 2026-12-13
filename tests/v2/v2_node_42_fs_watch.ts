export {};
// fs.watch on Linux (inotify, as libuv): 'change' (eventType, filename) for a directory's entries and for a watched file,
// "rename" for create / delete / move, Buffer names with encoding "buffer", close → 'close', errors for a missing path,
// a persistent watcher keeps the process alive until closed, an unref'd one does not
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "v2watch-"));
const tick = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const log: string[] = [];
const w = fs.watch(dir, (type, name) => log.push(`dir ${type} ${name}`));
w.on("close", () => console.log("dir watcher closed"));
const fw = { w: null as fs.FSWatcher | null };

async function main(): Promise<void> {
  fs.writeFileSync(path.join(dir, "a.txt"), "1");
  await tick(50);
  fw.w = fs.watch(path.join(dir, "a.txt"), { encoding: "buffer" }, (type, name) => log.push(`file ${type} ${JSON.stringify(name)}`));
  fs.appendFileSync(path.join(dir, "a.txt"), "2");
  await tick(50);
  fs.renameSync(path.join(dir, "a.txt"), path.join(dir, "b.txt"));
  await tick(50);
  fs.mkdirSync(path.join(dir, "sub"));
  fs.rmdirSync(path.join(dir, "sub"));
  await tick(50);
  fs.unlinkSync(path.join(dir, "b.txt"));
  await tick(50);
  for (const l of log) console.log(l);
  fw.w.close();
  w.close();
  try {
    fs.watch(path.join(dir, "missing"));
  } catch (e: any) {
    console.log(e.code, e.errno, e.syscall, e.message.replace(dir, "<dir>"), e.filename === path.join(dir, "missing"));
  }
  try {
    fs.watch(dir, { encoding: "nope" as any });
  } catch (e: any) {
    console.log(e.code, e.message);
  }
  fs.rmSync(dir, { recursive: true });
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), "v2watch-"));
  const u = fs.watch(dir2, { persistent: false });
  u.on("change", () => console.log("unexpected"));
  process.on("exit", () => {
    fs.rmSync(dir2, { recursive: true });
    console.log("exit");
  });
}
main();
