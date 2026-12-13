// The child has written its output and exited before the event loop looks at either: like Node, the output comes first, so the
// "line" handler still kills the not-yet-reaped child (killed = true) and pauses stdout (rl.close()) before "exit"; "close" then
// still fires. Before the fix tsn handled the exit first: kill() returned false and "close" never came (the program printed nothing).
import { spawn, spawnSync } from "node:child_process";
import { createInterface } from "node:readline";

const child = spawn("sh", ["-c", "echo a; echo b; echo c; echo warn >&2"], { stdio: ["ignore", "pipe", "pipe"] });
const rl = createInterface({ input: child.stdout });
const lines: string[] = [];
rl.on("line", (line) => {
  lines.push(line);
  if (lines.length === 1) {
    rl.close();
    console.log("kill sent: " + String(child.kill()));
  }
});
child.on("close", (code, signal) => {
  console.log(`close code=${code} signal=${signal} killed=${child.killed} lines=${lines.join(",")}`);
});
// let the child finish before the loop runs: its output and its exit are then ready at the same time
spawnSync("sleep", ["0.3"]);
