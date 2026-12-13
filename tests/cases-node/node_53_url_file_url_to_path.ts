// Test url.fileURLToPath: turn a received file:// URL back into a path on disk (percent escapes are decoded, query and fragment are dropped).
import { fileURLToPath } from "node:url";

const addresses: string[] = [
  "file:///srv/app/config%20file.json",
  "file:///srv/app/100%25%20done.txt",
  "file:///srv/app/report%231.md",
  "file:///srv/app/query%3Fa=1.txt",
  "file:///srv/app/notes%5B1%5D.txt",
  "file:///srv/app/index.ts?raw=1",
  "file:///srv/app/index.ts#top",
  "file:///srv/app/index.ts?raw=1#top",
  "file:///srv/data//double.txt",
  "file:///srv/data/./a/../b.txt",
  "file:/srv/one-slash.txt",
  "FILE:///srv/upper.txt",
  "file://localhost/srv/local.txt",
  "file:///srv/dir/",
];

let decoded = 0;
for (const address of addresses) {
  const path = fileURLToPath(address);
  decoded++;
  console.log(path);
}

// Bad URLs: encoded slashes and other protocols must error
let encodedSlash = "";
try {
  fileURLToPath("file:///srv/a%2Fb.txt");
} catch (e) {
  encodedSlash = e instanceof TypeError ? e.message : "别的错误";
}
let wrongScheme = "";
try {
  fileURLToPath("https://example.com/srv/a.txt");
} catch (e) {
  wrongScheme = e instanceof TypeError ? e.message : "别的错误";
}
console.log(decoded, encodedSlash);
console.log(wrongScheme);
