// child.unref() / ref(): whether a running child keeps the process alive. Writes to a child that does not read its stdin do
// not block the process: the event loop goes on and the write calls back when the child reads.
import { spawn } from "node:child_process";

// keeps the process alive: not unref'd any more
const a = spawn("sleep", ["0.2"], { stdio: "ignore" });
a.unref();
a.ref();
a.on("exit", (code) => console.log("a exit", code));

// a slow reader
const big = Buffer.alloc(400_000, "x");
const b = spawn("sh", ["-c", "sleep 0.3; wc -c"], { stdio: ["pipe", "pipe", "inherit"] });
let ticks = 0;
const t = setInterval(() => ticks++, 20);
let out = "";
b.stdout!.setEncoding("utf8");
b.stdout!.on("data", (d) => (out += d));
console.log("write", b.stdin!.write(big, (e) => console.log("written", e ?? null, ticks > 3)));
b.stdin!.end("tail", () => console.log("ended"));
b.on("close", (code) => {
  clearInterval(t);
  console.log("b close", code, out.trim());
  destroyed();
});

// destroyed with a write pending
function destroyed(): void {
  const c = spawn("sleep", ["5"], { stdio: ["pipe", "ignore", "ignore"] });
  c.stdin!.write(big, (e) => console.log("c written", e ?? null));
  c.stdin!.on("error", (e) => console.log("c error", e.message));
  c.stdin!.on("close", () => {
    console.log("c stdin closed");
    c.kill();
  });
  c.on("exit", (code, sig) => {
    console.log("c exit", code, sig);
    broken();
  });
  setTimeout(() => c.stdin!.destroy(), 50);
}

// a child that closed its stdin
function broken(): void {
  const e = spawn("sh", ["-c", "exec 0<&-; echo ready; sleep 0.3"], { stdio: ["pipe", "pipe", "ignore"] });
  e.stdin!.on("error", (err) => console.log("e error", err.message));
  e.stdout!.on("data", () => e.stdin!.write("x", (err) => console.log("e written", err!.message)));
  e.on("close", (code, sig) => {
    console.log("e close", code, sig);
    last();
  });
}

// does not keep the process alive
function last(): void {
  const d = spawn("sleep", ["30"], { stdio: "ignore", detached: true });
  d.unref();
  d.on("exit", () => console.log("not reached"));
  const pid = d.pid!;
  process.on("exit", (code) => {
    console.log("exit", code, d.exitCode);
    process.kill(pid);
  });
}
