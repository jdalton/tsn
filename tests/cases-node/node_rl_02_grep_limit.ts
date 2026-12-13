// pi's grep tool usage: readline reads the child's output; once enough is collected, rl.close() and kill the child; standard error is collected separately.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

function collect(limit: number): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const child = spawn("sh", ["-c", "i=0; while [ $i -lt 1000 ]; do echo match:$i; i=$((i+1)); done; echo warn >&2"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    const rl = createInterface({ input: child.stdout });
    let stderr = "";
    const out: string[] = [];
    let killed = false;
    child.stderr?.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    rl.on("line", (line) => {
      if (out.length >= limit) {
        if (!killed) {
          killed = true;
          rl.close();
          child.kill();
        }
        return;
      }
      out.push(line.toUpperCase());
    });
    child.on("error", (e) => reject(e));
    child.on("close", (code) => {
      out.push(`code=${killed ? "killed" : code} stderr=${killed ? "?" : JSON.stringify(stderr)}`);
      resolve(out);
    });
  });
}

async function main(): Promise<void> {
  console.log((await collect(3)).join("\n"));
  console.log((await collect(5000)).slice(-2).join("\n"));
}
main();
