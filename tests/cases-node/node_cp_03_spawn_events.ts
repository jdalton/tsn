// spawn: order of events (spawn -> data -> exit -> close), exit code, killed by signal, error and close when the command doesn't exist, kill.
import { spawn } from "node:child_process";

function step1(next: () => void): void {
  const c = spawn("sh", ["-c", "echo a; echo b; exit 3"]);
  console.log("pid", typeof c.pid, c.stdin !== null, c.killed, c.exitCode, c.signalCode, c.spawnfile, JSON.stringify(c.spawnargs));
  const events: string[] = [];
  let out = "";
  c.on("spawn", () => events.push("spawn"));
  c.stdout.on("data", (d: Buffer) => {
    out += d.toString();
  });
  // Whether stdout's "end" or "exit" comes first depends on timing (unstable in Node too); only record whether they happen
  let ended = false;
  c.stdout.on("end", () => {
    ended = true;
  });
  c.on("exit", (code, sig) => {
    events.push(`exit ${code} ${sig}`);
  });
  c.on("close", (code: number | null, sig: NodeJS.Signals | null) => {
    events.push(`close ${code} ${sig}`);
    console.log(events.join(", "));
    console.log(JSON.stringify(out), c.exitCode, c.signalCode, ended);
    next();
  });
}

function step2(next: () => void): void {
  const e = spawn("no-such-command-xyz", ["x", "y"]);
  console.log("e.pid", e.pid);
  e.on("error", (err: NodeJS.ErrnoException) => console.log("error", err.message, err.code, err.errno, err.syscall, err.path));
  e.on("exit", (c) => console.log("exit should not happen", c));
  e.on("close", (c, s) => {
    console.log("close", c, s);
    next();
  });
}

function step3(next: () => void): void {
  const f = spawn("sleep", ["5"]);
  f.on("exit", (c, s) => {
    console.log("exit", c, s, f.killed, f.signalCode);
  });
  f.on("close", () => next());
  console.log("kill", f.kill());
}

function step4(next: () => void): void {
  const g = spawn("sleep", ["5"]);
  g.on("exit", (c, s) => {
    console.log("exit", c, s, g.killed);
    next();
  });
  g.kill("SIGKILL");
}

function step5(): void {
  // stdio: only standard error; cwd, env
  const h = spawn("sh", ["-c", "echo $TSN_Y; pwd >&2"], { cwd: "/", env: { TSN_Y: "why", PATH: process.env.PATH }, stdio: ["ignore", "ignore", "pipe"] });
  console.log(h.stdin === null, h.stdout === null, h.stderr !== null);
  let err = "";
  h.stderr?.on("data", (d) => {
    err += String(d);
  });
  h.on("close", (code) => console.log("close", code, JSON.stringify(err)));
}

step1(() => step2(() => step3(() => step4(() => step5()))));
