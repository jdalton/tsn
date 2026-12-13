// execSync / execFileSync: return standard output; when the exit code is not 0 throw "Command failed", with status, stdout, stderr on the error.
import { execFileSync, execSync } from "node:child_process";

console.log(execSync("echo hello").toString().trim());
console.log(JSON.stringify(execSync("printf 'a b'", { encoding: "utf8" })));
console.log(JSON.stringify(execSync("echo $GREETING", { encoding: "utf-8", env: { GREETING: "hi there" } })));
const out = execSync("tr a-z A-Z", { input: "shout\n", encoding: "utf8" });
console.log(out);

function tryRun(cmd: string): void {
  try {
    execSync(cmd, { stdio: "pipe" });
    console.log("ok", cmd);
  } catch (e) {
    // The status, stdout, etc. on the error are not in the declarations: read as dynamic values
    const err: any = e;
    console.log(JSON.stringify(err.message), err.status, err.signal, JSON.stringify(String(err.stdout)), JSON.stringify(String(err.stderr)));
  }
}
tryRun("true");
tryRun("echo partial; echo bad >&2; exit 4");
tryRun("exit 1");
tryRun("kill -TERM $$");

try {
  execSync("sleep 3", { encoding: "utf8", timeout: 100, stdio: ["ignore", "pipe", "ignore"] });
} catch (e) {
  const err: any = e;
  console.log("timeout:", err.message, err.status, err.signal);
}

console.log(execFileSync("echo", ["file", "args"]).toString());
console.log(execFileSync("sh", ["-c", "echo $0 $1", "zero", "one"], { encoding: "utf8" }));
try {
  execFileSync("no-such-binary-xyz", ["q"]);
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.message, err.code, err.syscall, err.path);
}
try {
  execFileSync("sh", ["-c", "exit 7"], { stdio: "pipe" });
} catch (e) {
  const err: any = e;
  console.log(err.message, err.status);
}
