export {};
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as posixPath from "node:path/posix";
import * as win32Path from "node:path/win32";
import { getSystemErrorMap } from "node:util";
import util from "node:util";

const pick = (c: string) => (c === "win32" ? win32Path : posixPath);
console.log(pick("win32").sep, pick("posix").sep, pick("win32").join("a", "..", "b", "c.txt"), pick("posix").join("a", "../b"));
console.log(win32Path.basename("C:\\x\\y.txt", ".txt"), (posixPath as any).default === (path as any).default, (win32Path as any).default === path.win32);
console.log(posixPath.join === path.join, win32Path.posix === path.posix, win32Path.isAbsolute("C:/"), posixPath.parse("/a/b.c").name);

const m = getSystemErrorMap();
console.log(m.size, m === util.getSystemErrorMap(), m.get(-2), [...m.keys()].join());
console.log([...m.values()].map(([a, b]) => a + "=" + b).join("\n"));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-"));
const f = path.join(dir, "a");
const fd = fs.openSync(f, "w+");
console.log(fs.writevSync(fd, [Buffer.from("ab"), new Uint8Array([99, 100]), Buffer.from("")]));
console.log(fs.writevSync(fd, [Buffer.from("X")], 1), fs.writevSync(fd, []));
console.log(fs.readFileSync(f, "latin1"));
try { fs.writevSync(fd, "x" as any); } catch (e) { console.log((e as any).code, (e as Error).message); }
try { fs.writevSync(fd, ["x"] as any); } catch (e) { console.log((e as any).code, (e as Error).message); }
const bufs = [Buffer.from("12"), Buffer.from("34")];
fs.writev(fd, bufs, 0, (err, n, b) => {
  console.log(err, n, b === bufs, fs.readFileSync(f, "latin1"));
  fs.closeSync(fd);
  fs.writev(fd, bufs, (e, n2) => {
    console.log((e as any).code, e!.message, n2);
    fs.rmSync(dir, { recursive: true });
  });
});
console.log(setTimeout.length, setInterval.length, setImmediate.length, clearTimeout.length, clearInterval.length, clearImmediate.length);
