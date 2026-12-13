// spawn's standard input (write / end), setEncoding, wrapping in a Promise (pi's bash tool uses it this way).
import { spawn } from "node:child_process";

function run(cmd: string, args: string[], input?: string): Promise<{ code: number | null; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      out += chunk;
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      err += chunk.toString("utf8");
    });
    child.on("error", (e) => reject(e));
    child.on("close", (code) => resolve({ code, out, err }));
    if (input !== undefined) {
      child.stdin?.on("error", () => {});
      child.stdin?.write("first line\n");
      child.stdin?.end(input);
    }
  });
}

async function main(): Promise<void> {
  const a = await run("cat", ["-n"], "second line\n");
  console.log(a.code, JSON.stringify(a.out), JSON.stringify(a.err));
  const b = await run("sh", ["-c", "printf 'h\\303\\251llo w\\303\\266rld'; echo oops >&2; exit 5"]);
  console.log(b.code, JSON.stringify(b.out), JSON.stringify(b.err));
  const c = await run("sort", [], "pear\napple\nfig\n");
  console.log(c.code, JSON.stringify(c.out));
  try {
    await run("nonexistent-tool-abc", []);
  } catch (e) {
    console.log("rejected:", (e as Error).message);
  }
  // Run several at once
  const all = await Promise.all([run("echo", ["one"]), run("echo", ["two"]), run("sh", ["-c", "sleep 0.05; echo three"])]);
  console.log(all.map((r) => r.out.trim()).join(","));
  // Lots of output
  const big = await run("sh", ["-c", "i=0; while [ $i -lt 30000 ]; do echo line$i; i=$((i+1)); done"]);
  const lines = big.out.split("\n");
  console.log(big.code, lines.length, lines[29999]);
}

main();
