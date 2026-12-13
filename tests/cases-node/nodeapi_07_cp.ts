// fs.cpSync: copying a directory tree, a single file, a symlink (a relative link is resolved against the source's directory, which
// is Node's default verbatimSymlinks: false), the mode bits, and the errors — a directory without recursive, a directory onto a
// file, a file onto a directory — plus force / errorOnExist / filter.
import { cpSync, mkdtempSync, writeFileSync, mkdirSync, readdirSync, readFileSync, symlinkSync, readlinkSync, rmSync, lstatSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";

const dir = mkdtempSync(tmpdir() + "/nodeapi_cp_");
mkdirSync(dir + "/src/deep", { recursive: true });
writeFileSync(dir + "/src/a.txt", "AAA");
writeFileSync(dir + "/src/deep/b.txt", "BBB");
chmodSync(dir + "/src/deep/b.txt", 0o640);
symlinkSync("a.txt", dir + "/src/link");

// A directory tree as one line: names sorted; a link target is shown relative to the test's own directory (its absolute prefix would
// differ between the Node run and the compiled run); a file shows its content and mode.
function describe(p: string): string {
  const st = lstatSync(p);
  if (!st.isDirectory()) return JSON.stringify(readFileSync(p, "utf8")) + " " + (st.mode % 4096).toString(8);
  const out: string[] = [];
  const walk = (d: string, pre: string): void => {
    const names = readdirSync(d);
    names.sort();
    for (const n of names) {
      const full = d + "/" + n;
      const s = lstatSync(full);
      if (s.isDirectory()) {
        out.push(pre + n + "/ " + (s.mode % 4096).toString(8));
        walk(full, pre + n + "/");
      } else if (s.isSymbolicLink()) {
        out.push(pre + n + " -> " + relativeToTestDir(readlinkSync(full)));
      } else {
        out.push(pre + n + " (" + readFileSync(full, "utf8") + ") " + (s.mode % 4096).toString(8));
      }
    }
  };
  walk(p, "");
  return out.join(", ");
}

function relativeToTestDir(target: string): string {
  return target.startsWith(dir + "/") ? "<dir>/" + target.slice(dir.length + 1) : target;
}

function attempt(label: string, run: () => void, p: string): void {
  try {
    run();
    console.log(label + ": ok " + describe(p));
  } catch (e) {
    console.log(label + ": " + String((e as NodeJS.ErrnoException).code));
  }
}

attempt("no recursive", () => {
  cpSync(dir + "/src", dir + "/d1", {} as never);
}, dir + "/d1");
attempt("recursive", () => {
  cpSync(dir + "/src", dir + "/d2", { recursive: true });
}, dir + "/d2");
attempt("again", () => {
  cpSync(dir + "/src", dir + "/d2", { recursive: true });
}, dir + "/d2");
writeFileSync(dir + "/src/a.txt", "CHANGED");
attempt("force false", () => {
  cpSync(dir + "/src", dir + "/d2", { recursive: true, force: false });
}, dir + "/d2");
attempt("errorOnExist", () => {
  cpSync(dir + "/src", dir + "/d2", { recursive: true, force: false, errorOnExist: true });
}, dir + "/d2");
attempt("filter", () => {
  cpSync(dir + "/src", dir + "/d3", { recursive: true, filter: (s: string) => !s.endsWith("b.txt") });
}, dir + "/d3");
attempt("single file", () => {
  cpSync(dir + "/src/deep/b.txt", dir + "/f1.txt");
}, dir + "/f1.txt");
attempt("dir onto a file", () => {
  cpSync(dir + "/src", dir + "/f1.txt", { recursive: true });
}, dir + "/f1.txt");
attempt("file onto a dir", () => {
  cpSync(dir + "/src/deep/b.txt", dir + "/d2", { recursive: true });
}, dir + "/d2");

// ---- the promise form (fs/promises.cp and fs.promises.cp) ----
import { cp, readFile as readFileP } from "node:fs/promises";
import { promises as fsPromises } from "node:fs";

async function main(): Promise<void> {
  writeFileSync(dir + "/p1.txt", "one");
  writeFileSync(dir + "/p2.txt", "two");
  mkdirSync(dir + "/psub");
  writeFileSync(dir + "/psub/p3.txt", "three");
  await cp(dir + "/p1.txt", dir + "/q1.txt");
  await cp(dir + "/psub", dir + "/qsub", { recursive: true });
  await fsPromises.cp(dir + "/p2.txt", dir + "/q2.txt");
  console.log("promise copies:", JSON.stringify(await readFileP(dir + "/q1.txt", "utf8")), JSON.stringify(await readFileP(dir + "/q2.txt", "utf8")), JSON.stringify(await readFileP(dir + "/qsub/p3.txt", "utf8")));
  try {
    await cp(dir + "/psub", dir + "/qsub2", {} as never);
  } catch (e) {
    console.log("promise without recursive:", String((e as NodeJS.ErrnoException).code));
  }
  rmSync(dir, { recursive: true, force: true });
}
main();
