// The synchronous part of child_process: the several forms of spawnSync, exit code, signal, timeout, missing command, input, stdio, env, cwd.
import { spawnSync } from "node:child_process";

function show(label: string, status: number | null, signal: string | null, error: Error | undefined): void {
  const err = error as NodeJS.ErrnoException | undefined;
  console.log(label, status, signal, err ? `${err.message} ${err.code} ${err.errno} ${err.syscall} ${err.path}` : "-");
}

const a = spawnSync("sh", ["-c", "echo out; echo err >&2; exit 2"], { encoding: "utf8" });
show("a", a.status, a.signal, a.error);
console.log(JSON.stringify(a.stdout), JSON.stringify(a.stderr), a.pid > 0, a.output.length);

const b = spawnSync("sh", ["-c", "printf 'x\\ny'"]);
show("b", b.status, b.signal, b.error);
console.log(b.stdout.length, b.stdout.toString("hex"), b.stderr.length);

const c = spawnSync("definitely-not-a-command-xyz", ["a", "b"]);
show("c", c.status, c.signal, c.error);
console.log(c.pid);

const d = spawnSync("sh", ["-c", "sleep 3"], { timeout: 100, encoding: "utf8" });
show("d", d.status, d.signal, d.error);

const e = spawnSync("sh", ["-c", "kill -9 $$"]);
show("e", e.status, e.signal, e.error);

const f = spawnSync("cat", ["-"], { input: "piped input\n", encoding: "utf8" });
show("f", f.status, f.signal, f.error);
console.log(JSON.stringify(f.stdout));

const g = spawnSync("sh", ["-c", "echo $TSN_X-$PWD"], { encoding: "utf8", env: { TSN_X: "hello", PATH: process.env.PATH }, cwd: "/tmp" });
console.log(JSON.stringify(g.stdout));

const h = spawnSync("sh", ["-c", "echo visible; echo hidden >&2"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
console.log(JSON.stringify(h.stdout), h.output[2] === null);

const i = spawnSync("sh", ["-c", "echo hi"], { cwd: "/nonexistent-dir-xyz", encoding: "utf8" });
show("i", i.status, i.signal, i.error);

// Large amount of output
const j = spawnSync("sh", ["-c", "i=0; while [ $i -lt 20000 ]; do echo line$i; i=$((i+1)); done"], { encoding: "utf8" });
const lines = j.stdout.split("\n");
console.log(j.status, lines.length, lines[0], lines[19999]);

// Large amount of input
let big = "";
for (let k = 0; k < 10000; k++) big += "row " + k + "\n";
const w = spawnSync("wc", ["-l"], { input: big, encoding: "utf8" });
console.log(w.stdout.trim());

const which = spawnSync("which", ["sh"], { encoding: "utf-8", timeout: 5000 });
console.log(which.status, which.stdout.trim().endsWith("/sh"));
console.log("empty args:", spawnSync("true", []).status);
