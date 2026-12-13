// Test the errors thrown by each function when a file does not exist: message, code, errno, syscall, and path all match Node.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-32-"));

function report(what: string, e: unknown): void {
  if (!(e instanceof Error)) {
    console.log(what, "not an error");
    return;
  }
  const err = e as NodeJS.ErrnoException;
  const msg = e.message.split(root).join("<root>");
  console.log(what + ": " + msg);
  console.log("  name=" + e.name + " code=" + err.code + " errno=" + err.errno + " syscall=" + err.syscall + " path=" + (err.path ?? "none").split(root).join("<root>"));
}

const missing = path.join(root, "missing.txt");
try { fs.readFileSync(missing, "utf8"); } catch (e) { report("read", e); }
try { fs.statSync(missing); } catch (e) { report("stat", e); }
try { fs.lstatSync(missing); } catch (e) { report("lstat", e); }
try { fs.readdirSync(missing); } catch (e) { report("readdir", e); }
try { fs.unlinkSync(missing); } catch (e) { report("unlink", e); }
try { fs.rmSync(missing); } catch (e) { report("rm", e); }
try { fs.rmdirSync(missing); } catch (e) { report("rmdir", e); }
try { fs.renameSync(missing, missing + ".new"); } catch (e) { report("rename", e); }
try { fs.copyFileSync(missing, missing + ".copy"); } catch (e) { report("copy", e); }
try { fs.accessSync(missing); } catch (e) { report("access", e); }
try { fs.realpathSync(missing); } catch (e) { report("realpath", e); }
try { fs.readlinkSync(missing); } catch (e) { report("readlink", e); }
try { fs.writeFileSync(path.join(root, "no", "dir", "f.txt"), "x"); } catch (e) { report("write", e); }
try { fs.appendFileSync(path.join(root, "no", "dir", "f.txt"), "x"); } catch (e) { report("append", e); }
try { fs.mkdirSync(path.join(root, "no", "dir")); } catch (e) { report("mkdir", e); }
try { fs.mkdtempSync(path.join(root, "no", "dir", "pre-")); } catch (e) { report("mkdtemp", e); }
try { fs.readFileSync("", "utf8"); } catch (e) { report("empty", e); }
fs.rmSync(root, { recursive: true });
console.log(fs.existsSync(root));
