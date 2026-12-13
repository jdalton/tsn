// path.posix / path.win32 as values of type PlatformPath (pi's utils/paths.ts getPlatformPathApi): lib/node/path+platform.ts.
import * as path from "node:path";
import { posix, win32 } from "node:path";

function getPlatformPathApi(win: boolean): typeof win32 {
  return win ? win32 : posix;
}
function key(p: string, win: boolean): string {
  const api = getPlatformPathApi(win);
  const r = api.resolve(p);
  return api === win32 ? r.toLowerCase() : r;
}
console.log(key("/A/b/../C", false));
console.log(key("C:\\X\\y\\..\\Z", true));
const apis: path.PlatformPath[] = [path.posix, path.win32, posix];
for (const a of apis) {
  console.log(a.sep, a.delimiter, a.join("a", "b", "../c"), a.normalize("x//y/./z"), a.isAbsolute("/q"), a.dirname("/d/e/f.txt"), a.basename("/d/e/f.txt", ".txt"), a.extname("g.tar.gz"));
}
console.log(apis[0] === posix, apis[2] === path.posix, apis[1] === win32, apis[0] === apis[1]);
console.log(posix.relative("/a/b/c", "/a/d"), path.posix.join("p", "q"), win32.join("p", "q"));
