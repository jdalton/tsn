// Built-in module functions: arguments evaluate left to right (added after merging w-fix4 and master; on master it was right to left).
import * as path from "node:path";
import * as fs from "node:fs";
import * as os from "node:os";
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
const j = path.join(mk("a", "x"), mk("b", "y"), mk("c", "z.txt"));
flush("join " + j);
const r = path.relative(mk("a", "/a/b"), mk("b", "/a/c/d"));
flush("relative " + r);
const b = path.basename(mk("a", "/q/file.tar.gz"), mk("b", ".gz"));
flush("basename " + b);
const tmp = path.join(os.tmpdir(), "tsn-eval-order-" + process.pid + ".txt");
fs.writeFileSync(mk("a", tmp), mk("b", "hello") + mk("c", " world"));
flush("write");
fs.appendFileSync(mk("a", tmp), mk("b", "!"));
const text = fs.readFileSync(mk("c", tmp), mk("d", "utf8") as "utf8");
flush("read " + text);
const ex = fs.existsSync(mk("a", tmp)) && mk("b", "yes") === "yes";
flush("exists " + ex);
fs.unlinkSync(tmp);
process.stdout.write(mk("a", "out:") + num("b", 1) + mk("c", "\n"));
flush("stdout");
const f = path.format({ dir: mk("a", "/d"), name: mk("b", "n"), ext: mk("c", ".e") });
flush("format " + f);
const pad = String(num("a", 7)).padStart(num("b", 3), mk("c", "0")) + path.sep.length;
flush("pad " + pad);
