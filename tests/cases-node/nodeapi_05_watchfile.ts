// fs.watchFile / fs.unwatchFile: stat polling (Node's implementation is a poll, not inotify): the listener gets (curr, prev) when a
// field libuv compares changed. A file that does not exist reports its first poll (with the zero stats) and keeps being polled until
// it appears; a file that disappears reports the zero stats too. Removing the last listener stops the polling, so the program can exit.
// The events of the two watched files are kept far enough apart in time that only one file can change between two polls.
import { watchFile, unwatchFile, writeFileSync, unlinkSync, appendFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const dir = mkdtempSync(tmpdir() + "/nodeapi_watch_");
const p1 = dir + "/a";
const p2 = dir + "/b"; // does not exist until later
writeFileSync(p1, "abc", "utf8");

let a = 0;
watchFile(p1, { interval: 40 }, (curr, prev) => {
  a++;
  console.log("A change", a, "size", curr.size, "prev size", prev.size, "is file", curr.isFile(), "mtime grew", curr.mtimeMs > prev.mtimeMs);
});
let b = 0;
watchFile(p2, { interval: 40 }, (curr, prev) => {
  b++;
  console.log("B change", b, "size", curr.size, "prev size", prev.size, "exists", curr.isFile());
});
// two more listeners on the same file, one of them removed by identity
let c1 = 0;
let c2 = 0;
const listener1 = () => {
  c1++;
};
const listener2 = () => {
  c2++;
};
watchFile(p1, { interval: 40 }, listener1);
watchFile(p1, { interval: 40 }, listener2);

setTimeout(() => {
  appendFileSync(p1, "de");
}, 100);
setTimeout(() => {
  writeFileSync(p2, "xy");
}, 300);
setTimeout(() => {
  unlinkSync(p1);
}, 500);
setTimeout(() => {
  console.log("counts: a", a, "b", b, "c1", c1, "c2", c2);
  unwatchFile(p1, listener1);
  unwatchFile(p1);
  unwatchFile(p2);
  unwatchFile(dir + "/never-watched");
  console.log("unwatched, exists after:", existsSync(p1), existsSync(p2));
  if (existsSync(p2)) unlinkSync(p2);
}, 700);
setTimeout(() => {
  console.log("done");
  rmSync(dir, { recursive: true, force: true });
}, 800);
