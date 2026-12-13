// Test url.pathToFileURL: write a batch of files to back up as file:// URLs and print a list (space, #, ?, %, ~ must be escaped).
import { pathToFileURL } from "node:url";

const files: string[] = [
  "/srv/app/config 备份.json",
  "/srv/app/index.ts",
  "/srv/app/100% 完成.txt",
  "/srv/app/报告#1.md",
  "/srv/app/查询?a=1.txt",
  "/srv/data/x~y.txt",
  "/srv/data/a+b&c=d.txt",
  "/srv/data/notes[1].txt",
];

for (const file of files) {
  const url = pathToFileURL(file);
  console.log(url.href);
  console.log("  " + url.protocol + String(url.hostname.length) + " " + url.pathname);
}

// Fetching the same URL again gives the same result; toString() is href
const first = pathToFileURL(files[0]);
const again = pathToFileURL(files[0]);
console.log(first.href === again.href, first.toString() === first.href);

// Directory form: the trailing slash is preserved
console.log(pathToFileURL("/srv/data/").href);
console.log(pathToFileURL("/srv/data/./sub/../out").href);
