// Test fs/promises readdir: name list, with encoding, and withFileTypes grouped by type.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-58-"));
  await fsp.writeFile(path.join(root, "a.txt"), "a");
  await fsp.writeFile(path.join(root, "b.md"), "b");
  await fsp.mkdir(path.join(root, "pkg"));
  await fsp.mkdir(path.join(root, "node_modules"));
  await fsp.symlink("a.txt", path.join(root, "link-to-a"));
  await fsp.symlink("pkg", path.join(root, "link-to-pkg"));

  const names = await fsp.readdir(root);
  console.log("count", names.length);
  console.log("has a.txt", names.indexOf("a.txt") >= 0);
  console.log("has pkg", names.indexOf("pkg") >= 0);
  const enc = await fsp.readdir(root, "utf8");
  console.log("encoding form same", enc.length === names.length);
  const opts = await fsp.readdir(root, { encoding: "utf8" });
  console.log("options form same", opts.length === names.length);

  const files: string[] = [];
  const dirs: string[] = [];
  const links: string[] = [];
  const entries = await fsp.readdir(root, { withFileTypes: true });
  for (const d of entries) {
    if (d.isFile()) files.push(d.name);
    else if (d.isDirectory()) dirs.push(d.name);
    else if (d.isSymbolicLink()) links.push(d.name);
    console.log("entry", d.name, d.isFile(), d.isDirectory(), d.isSymbolicLink(), d.parentPath === root, d.isFIFO());
  }
  console.log("files: " + files.sort().join(","));
  console.log("dirs: " + dirs.sort().join(","));
  console.log("links: " + links.sort().join(","));
  console.log("groups add up", files.length + dirs.length + links.length === names.length);
  // Empty directory
  const empty = path.join(root, "empty");
  await fsp.mkdir(empty);
  console.log("empty:", (await fsp.readdir(empty)).length, (await fsp.readdir(empty, { withFileTypes: true })).length);
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
