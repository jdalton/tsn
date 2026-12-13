// Test process.platform / arch / pid / cwd: choose the path separator and config directory by platform, and check basic properties of process info.
import * as path from "path";

function configDir(platform: string, home: string): string {
  if (platform === "win32") return home + "\\AppData\\Roaming\\app";
  if (platform === "darwin") return path.join(home, "Library", "Application Support", "app");
  return path.join(home, ".config", "app");
}

console.log(process.platform);
console.log(configDir(process.platform, "/home/u"));
console.log(configDir("darwin", "/Users/u"));
console.log(process.platform === "linux" ? "posix" : "other", process.platform !== "win32");
const known = ["x64", "arm64", "ia32", "arm"];
console.log(known.indexOf(process.arch) >= 0, process.arch.length > 0);
console.log(process.pid > 0, Number.isInteger(process.pid), process.ppid > 0);
const cwd = process.cwd();
console.log(path.isAbsolute(cwd), cwd === path.resolve("."), cwd === path.resolve(), path.resolve("x") === path.join(cwd, "x"));
console.log(path.relative(cwd, path.join(cwd, "a", "b")));
console.log(process.getuid!() >= 0, process.getgid!() >= 0, process.geteuid!() === process.getuid!());
