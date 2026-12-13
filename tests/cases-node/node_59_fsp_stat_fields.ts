// Test fs/promises stat / lstat: size, type, and times are positive; the two views of a symlink differ.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-59-"));
  const file = path.join(root, "data.txt");
  await fsp.writeFile(file, "hello world");
  const st = await fsp.stat(file);
  console.log("file:", st.isFile(), st.isDirectory(), st.isSymbolicLink(), st.isFIFO(), st.size);
  console.log("times positive:", st.mtimeMs > 0, st.atimeMs > 0, st.ctimeMs > 0);
  console.log("nlink", st.nlink, "blocks positive", st.blocks > 0);
  const dir = path.join(root, "sub");
  await fsp.mkdir(dir);
  const dst = await fsp.stat(dir);
  console.log("dir:", dst.isFile(), dst.isDirectory(), dst.isSymbolicLink());
  // Symlink: stat follows it, lstat looks at the link itself
  const link = path.join(root, "link");
  await fsp.symlink("data.txt", link);
  const viaLink = await fsp.stat(link);
  const linkItself = await fsp.lstat(link);
  console.log("via link:", viaLink.isFile(), viaLink.size);
  console.log("link itself:", linkItself.isFile(), linkItself.isSymbolicLink(), linkItself.size > 0);
  // Check after a partial write: size follows the content
  await fsp.appendFile(file, "!!!");
  console.log("after append", (await fsp.stat(file)).size);
  // The form with options (here only an empty object that does not change behavior)
  console.log("with options", (await fsp.stat(file, {})).size, (await fsp.lstat(link, {})).isSymbolicLink());
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
