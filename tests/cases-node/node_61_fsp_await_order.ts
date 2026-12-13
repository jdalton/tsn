// Test await ordering: statements before an await finish first, then callbacks run in registration order, one await after another.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function both(a: string, b: string): Promise<string> {
  const x = await fsp.readFile(a, "utf8");
  const y = await fsp.readFile(b, "utf8");
  return x + "+" + y;
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-61-"));
  const a = path.join(root, "a.txt");
  const b = path.join(root, "b.txt");
  await fsp.writeFile(a, "AAA");
  await fsp.writeFile(b, "BBB");

  console.log("1 before");
  const pa = fsp.readFile(a, "utf8");
  pa.then((t: string) => console.log("3 then a got", t));
  console.log("2 after creating the promise");
  const ta = await pa;
  console.log("4 awaited", ta);

  console.log("5 start");
  const first = await fsp.readFile(a, "utf8");
  console.log("6 first", first);
  const second = await fsp.readFile(b, "utf8");
  console.log("7 second", second);

  const pair = await Promise.all([fsp.readFile(a, "utf8"), fsp.readFile(b, "utf8")]);
  console.log("8 all", pair[0], pair[1]);

  const c = path.join(root, "c.txt");
  await fsp.writeFile(c, "CCC");
  console.log("9 size after await", (await fsp.stat(c)).size);

  console.log("10 nested", await both(a, b));

  // Insert a synchronous statement between two awaits: it prints between the two reads
  const p1 = fsp.readFile(a, "utf8");
  console.log("11 between");
  console.log("12 p1", await p1);

  await fsp.rm(root, { recursive: true, force: true });
  console.log("13 done", (await fsp.readdir(os.tmpdir())).length > 0);
}

main();
