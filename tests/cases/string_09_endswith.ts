// Tests endsWith: classify by file extension, and count the files and total bytes of each kind.
interface ExtStat {
  ext: string;
  count: number;
  bytes: number;
}

const files: string[] = [
  "src/index.ts",
  "src/util.ts",
  "src/legacy.js",
  "config/app.json",
  "config/tsconfig.json",
  "docs/readme.md",
  "docs/guide.md",
  "build/out.js",
  "assets/logo.png",
  "notes.txt",
  "src/main.ts",
  "config/prod.json",
];

const exts: string[] = [".ts", ".js", ".json", ".md"];
const stats: ExtStat[] = [];
for (let i = 0; i < exts.length; i++) {
  stats.push({ ext: exts[i], count: 0, bytes: 0 });
}
const unknown: string[] = [];
const baseNames: string[] = [];
for (let i = 0; i < files.length; i++) {
  const f = files[i];
  const size = 100 + ((i * 73) % 900);
  let found = false;
  for (let j = 0; j < stats.length; j++) {
    if (f.endsWith(stats[j].ext)) {
      stats[j].count++;
      stats[j].bytes += size;
      found = true;
      break;
    }
  }
  if (!found) {
    unknown.push(f);
  }
  const dot = f.lastIndexOf(".");
  baseNames.push(f.substring(dot + 1) + ":" + size);
}
const report: string[] = [];
let totalBytes = 0;
for (let i = 0; i < stats.length; i++) {
  totalBytes += stats[i].bytes;
  report.push(stats[i].ext + "=" + stats[i].count + "/" + stats[i].bytes);
}
console.log("files", files.length, "bytes", totalBytes);
console.log("stats", report.join(","));
console.log("unknown", unknown.join(","), "count", unknown.length);
console.log("bases", baseNames.join(" "));
console.log("emptySuffix", files[0].endsWith(""), "caseSensitive", files[0].endsWith(".TS"));
