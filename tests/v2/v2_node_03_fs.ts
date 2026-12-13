export {};
import * as fs from "fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const dir = fs.mkdtempSync(join(tmpdir(), "v2node-"));
const f = join(dir, "a.txt");
fs.writeFileSync(f, "héllo\n");
fs.appendFileSync(f, "world\n", "utf8");
console.log(JSON.stringify(fs.readFileSync(f, "utf8")), fs.readFileSync(f, { encoding: "utf8" }).length);
console.log(fs.existsSync(f), fs.existsSync(join(dir, "nope")), fs.existsSync(3 as unknown as string));
const st = fs.statSync(f)!;
console.log(st.isFile(), st.isDirectory(), st.size, typeof st.mtimeMs, st.mtime instanceof Date);
console.log(fs.mkdirSync(join(dir, "x/y/z"), { recursive: true }) === join(dir, "x"), fs.mkdirSync(join(dir, "x/y"), { recursive: true }));
fs.writeFileSync(join(dir, "x/b.txt"), "b");
console.log(fs.readdirSync(dir), fs.readdirSync(dir, { recursive: true }));
for (const d of fs.readdirSync(join(dir, "x"), { withFileTypes: true })) console.log(d.name, d.isDirectory(), d.isFile());
fs.renameSync(join(dir, "x/b.txt"), join(dir, "c.txt"));
fs.copyFileSync(join(dir, "c.txt"), join(dir, "d.txt"));
fs.symlinkSync("c.txt", join(dir, "l"));
console.log(fs.readlinkSync(join(dir, "l")), fs.lstatSync(join(dir, "l"))!.isSymbolicLink(), fs.readFileSync(join(dir, "l"), "utf8"));
console.log(fs.statSync(join(dir, "missing"), { throwIfNoEntry: false }));
try {
  fs.readFileSync(join(dir, "missing"), "utf8");
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.message.replace(dir, "<dir>"), err.code, err.errno, err.syscall, err instanceof Error);
}
try {
  fs.mkdirSync(f);
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code, (e as NodeJS.ErrnoException).syscall);
}
try {
  fs.rmSync(join(dir, "x"));
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}
const fd = fs.openSync(join(dir, "w.txt"), "w");
console.log(fs.writeSync(fd, "abc"), fs.writeSync(fd, "Z", 1));
fs.closeSync(fd);
console.log(fs.readFileSync(join(dir, "w.txt"), "utf8"), fs.constants.O_CREAT, (fs as unknown as { F_OK: number }).F_OK);
fs.rmSync(dir, { recursive: true, force: true });
console.log(fs.existsSync(dir));
