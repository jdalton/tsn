import { spawnSync, execSync, execFileSync } from "node:child_process";
import cp from "child_process";

const r = spawnSync("sh", ["-c", "echo out; echo err >&2; exit 3"]);
console.log(Object.keys(r).join(","), r.status, r.signal, r.pid > 0, r.stdout.toString(), r.stderr.toString(), r.output.length, r.output[0]);
const s = spawnSync("cat", { input: "piped input", encoding: "utf8" });
console.log(JSON.stringify([s.stdout, s.stderr, s.status]));
const k = spawnSync("sh", ["-c", "kill -9 $$"]);
console.log(k.status, k.signal);
const t = spawnSync("sleep", ["5"], { timeout: 50 });
console.log((t.error as any).code, (t.error as any).syscall, t.signal, t.status);
const e = spawnSync("definitely-not-a-command-xyz", ["a"]);
console.log(Object.keys(e).join(","), (e.error as any).code, (e.error as any).errno, (e.error as any).syscall, (e.error as any).path, JSON.stringify((e.error as any).spawnargs), e.status, e.pid, e.output);
console.log(execSync("echo hello").toString().trim(), execSync("printf '%s' $X", { env: { X: "fromenv" }, encoding: "utf8" }), execFileSync("echo", ["a", "b"], { encoding: "utf8" }).trim());
console.log(cp.execSync("pwd", { cwd: "/tmp", encoding: "utf8" }).trim(), spawnSync("echo", ["$HOME"], { shell: true, encoding: "utf8", env: { HOME: "/h" } }).stdout.trim());
try {
  execSync("echo bad >&2; exit 2", { stdio: "pipe" });
} catch (err) {
  const x = err as any;
  console.log(JSON.stringify(x.message), x.status, x.signal, x.stderr.toString(), x.stdout.length);
}
try {
  execFileSync("false");
} catch (err) {
  console.log((err as Error).message, (err as any).status);
}
