// The path module itself used as a value (pi's core/tools/find.ts: `pathModule: path.PlatformPath = path`).
import path from "path";

function rel(p: string, root: string, pathModule: path.PlatformPath = path): string {
	const had = p.endsWith(pathModule.sep);
	const r = pathModule.isAbsolute(p) ? pathModule.relative(root, p) : p;
	const s = r.split(pathModule.sep).join("/");
	return had && !s.endsWith("/") ? `${s}/` : s;
}

console.log(rel("/a/b/c/", "/a"));
console.log(rel("x/y", "/a"));
console.log(rel("/a/b/c", "/a", path.posix));
const m: path.PlatformPath = path;
console.log(m.join("a", "..", "b"), m.sep, m === path.posix);
