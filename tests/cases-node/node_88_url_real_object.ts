// Test that pathToFileURL returns a real URL object: all properties present, mutable, works with instanceof, and convertible back via fileURLToPath.
import { fileURLToPath, pathToFileURL } from "node:url";
import * as path from "node:path";

const u = pathToFileURL("/srv/app/data/报告 2024.csv");
console.log(u instanceof URL, u.protocol, "[" + u.host + "]", u.origin);
console.log(u.pathname);
console.log(u.search === "", u.hash === "", u.searchParams.size);
console.log(fileURLToPath(u));
console.log(fileURLToPath(u.href) === fileURLToPath(u));

// Resolve a sibling file relative to it
const sibling = new URL("./汇总.csv", u);
const parent = new URL("..", u);
console.log(fileURLToPath(sibling), fileURLToPath(parent));
console.log(path.basename(fileURLToPath(sibling)), path.dirname(fileURLToPath(u)));

// Change the path, add query and fragment: they are ignored when converting back to a path
u.pathname = "/srv/app/data/other file.txt";
u.search = "?raw=1";
u.hash = "#L10";
console.log(u.href);
console.log(fileURLToPath(u));

// A batch of paths converted back and forth
const files = ["/tmp/a b.txt", "/tmp/100%.log", "/tmp/dir/", "/tmp/问号?.md", "/tmp/井号#.md", "/tmp/C:/odd"];
for (const f of files) {
  const url = pathToFileURL(f);
  console.log(url.href, fileURLToPath(url) === f);
}

// A hand-written file: URL
console.log(fileURLToPath(new URL("file:///etc/hosts")));
console.log(fileURLToPath(new URL("file://localhost/etc/hosts")));
console.log(fileURLToPath("file:///a%20b/%E4%B8%AD%E6%96%87.txt"));
console.log(fileURLToPath("file:///a/./b/../c"));
