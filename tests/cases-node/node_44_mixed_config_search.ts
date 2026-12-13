// Integration test: search for a config file across several candidate locations in order, using the first that exists; the paths are built by spreading an array.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-44-"));

function findConfig(start: string, name: string): string | undefined {
  let dir = start;
  for (;;) {
    const candidate = path.join(dir, name);
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir || dir === root) return undefined;
    dir = parent;
  }
}

const segments = ["workspace", "packages", "core", "src"];
const deep = path.join(root, ...segments);
fs.mkdirSync(deep, { recursive: true });
console.log(path.relative(root, deep), path.relative(root, path.join(root, ...segments.slice(0, 2), "..", "x")));
console.log(findConfig(deep, "app.config") === undefined);
fs.writeFileSync(path.join(root, "workspace", "app.config"), "level=workspace");
const first = findConfig(deep, "app.config");
console.log(first === undefined ? "none" : path.relative(root, first));
fs.writeFileSync(path.join(root, ...segments.slice(0, 3), "app.config"), "level=core");
const second = findConfig(deep, "app.config");
if (second !== undefined) console.log(path.relative(root, second), fs.readFileSync(second, "utf8"));
const fromSibling = findConfig(path.join(root, "workspace", "packages"), "app.config");
if (fromSibling !== undefined) console.log(fs.readFileSync(fromSibling, "utf8"));
console.log(path.resolve(root, ...segments) === deep, path.resolve(...["/a", "b", "../c"]));
fs.rmSync(root, { recursive: true });
