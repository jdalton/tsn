import * as fs from "node:fs";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fsm from "node:fs";
const { ReadStream } = fsm;
const dir = mkdtempSync(join(tmpdir(), "fscb-"));
const f = join(dir, "a.txt");
writeFileSync(f, "hello");
console.log("sync before callbacks");
fs.readFile(f, "utf8", (err, data) => {
  console.log("readFile", err, data);
  fs.lstat(f, (err2, st) => {
    console.log("lstat", err2, st.isFile(), st.size);
    fs.realpath(dir, (err3, p) => {
      console.log("realpath", err3, typeof p);
      fs.readFile(join(dir, "nope"), (err4: any) => {
        console.log("missing", err4.code, err4.syscall);
        fs.mkdir(join(dir, "x", "y"), { recursive: true }, (...a: unknown[]) => {
          console.log("mkdir args", a.length, typeof a[1]);
          fs.mkdir(join(dir, "z"), (...b: unknown[]) => {
            console.log("mkdir2 args", b.length);
            fs.exists(f, (e) => {
              console.log("exists", e);
              const rs = fs.createReadStream(f);
              console.log("instanceof", rs instanceof ReadStream, rs instanceof fs.ReadStream);
              rs.on("data", (c) => console.log("data", String(c)));
              rs.on("close", () => rmSync(dir, { recursive: true }));
            });
          });
        });
      });
    });
  });
});
try { (fs.readFile as any)(f, "utf8"); } catch (e: any) { console.log("no cb:", e.code, e.message); }
process.chdir(dir);
console.log(process.cwd() === fs.realpathSync(dir));
try { process.chdir(join(dir, "nope")); } catch (e: any) { console.log(e.code, e.syscall, e.message.replaceAll(dir, "<d>").replace(/'[^']*' ->/, "'<cwd>' ->")); }
