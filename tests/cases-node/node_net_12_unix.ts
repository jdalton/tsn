// node:net's Unix domain: an abstract socket's address() returns unchanged (with the leading \0); a filesystem path is unlinked after close().
import { createServer } from "node:net";
import { existsSync, mkdirSync, rmdirSync } from "node:fs";

async function main(): Promise<void> {
  const s = createServer(() => {});
  const apath = "\0tsn-abs-" + process.pid;
  await new Promise<void>((resolve, reject) => {
    s.once("error", reject);
    s.listen(apath, resolve);
  });
  const a = s.address();
  console.log("abstract-nul", typeof a === "string" && a.charCodeAt(0) === 0);
  await new Promise<void>((resolve) => s.close(() => resolve()));

  const dir = "/tmp/tsn-unix-" + process.pid;
  mkdirSync(dir);
  const fspath = dir + "/sock";
  const s2 = createServer(() => {});
  await new Promise<void>((resolve, reject) => {
    s2.once("error", reject);
    s2.listen(fspath, resolve);
  });
  const a2 = s2.address();
  console.log("fs-addr-string", typeof a2 === "string");
  console.log("fs-before", existsSync(fspath));
  await new Promise<void>((resolve) => s2.close(() => resolve()));
  console.log("fs-after", existsSync(fspath));
  rmdirSync(dir);
}

main();
