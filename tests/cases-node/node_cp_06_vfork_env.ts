// How the child process is started (vfork): the command is found via the child's own PATH; signals blocked/ignored in the parent are restored to default in the child;
// When it can't start, the parent's environment is unaffected; start many in a row.
import { spawnSync, execFileSync } from "child_process";

const r1 = spawnSync("ls", ["/"], { env: { PATH: "/nonexistent-dir" } });
console.log(r1.error ? (r1.error as NodeJS.ErrnoException).code : "no error", r1.status);
const r2 = spawnSync("ls", ["/"], { env: { PATH: "/usr/bin:/bin" }, encoding: "utf8" });
console.log(r2.status, r2.stdout.includes("usr"));
console.log(typeof process.env.PATH === "string" && process.env.PATH.length > 0);

// SIGPIPE: Node itself ignores it, in the child it's the default (yes is killed by SIGPIPE, 141, when head closes the pipe)
const r3 = spawnSync("bash", ["-c", 'yes | head -1 > /dev/null; echo "${PIPESTATUS[0]}"'], { encoding: "utf8" });
console.log(r3.stdout.trim());

let n = 0;
for (let i = 0; i < 50; i++) {
  const out = execFileSync("echo", [String(i)], { encoding: "utf8" });
  if (out === i + "\n") n++;
}
console.log(n);
const r4 = spawnSync("definitely-not-a-command-xyz");
if (r4.error) console.log((r4.error as NodeJS.ErrnoException).code, (r4.error as NodeJS.ErrnoException).syscall);
const r5 = spawnSync("pwd", [], { cwd: "/tmp", encoding: "utf8" });
console.log(r5.stdout.trim());
