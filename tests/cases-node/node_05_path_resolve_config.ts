// Tests path.resolve and isAbsolute: resolve paths written in the config to absolute paths (using only absolute starting points; the result does not contain the current directory).
import { resolve, isAbsolute, sep, delimiter } from "path";

const base = "/etc/app";
const entries = ["conf.d/a.conf", "/var/log/app.log", "../shared/x", "./run/../run/pid", "", "."];
let abs = 0;
for (const e of entries) {
  if (isAbsolute(e)) abs++;
  console.log(e + " -> " + resolve(base, e));
}
console.log("absolute inputs " + abs);
console.log(resolve("/a", "b", "c"));
console.log(resolve("/a", "/b", "c"));
console.log(resolve("/a/b", "../../../.."));
console.log(resolve("/"));
console.log(resolve("/a/", ""));
console.log(resolve("/x", "y", "..", "z/"));
// A relative starting point: the result begins with the current directory; only check whether it is absolute and whether the ending is correct.
const r = resolve("some", "where");
console.log(isAbsolute(r), r.endsWith(sep + "some" + sep + "where"));
console.log(resolve() === resolve("."), resolve("") === resolve());
console.log(isAbsolute(""), isAbsolute("/"), isAbsolute("a/b"), isAbsolute("./a"), isAbsolute("//x"));
const searchPath = ["/usr/bin", "/bin", "/usr/local/bin"].join(delimiter);
console.log(searchPath, searchPath.split(delimiter).length);
