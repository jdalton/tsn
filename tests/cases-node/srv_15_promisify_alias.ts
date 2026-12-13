import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function run(command: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return execFileAsync(command, args, { encoding: "utf8", maxBuffer: 1024 * 1024, timeout: 5_000 }).then(({ stdout, stderr }) => ({ stdout, stderr }));
}

async function main(): Promise<void> {
  const a = await run("echo", ["hello", "world"]);
  console.log(JSON.stringify(a));
  const b = await execFileAsync("sh", ["-c", "printf out; printf err >&2"]);
  console.log(b.stdout, b.stderr);
  try {
    await execFileAsync("sh", ["-c", "exit 3"]);
  } catch (e) {
    console.log("failed", (e as { code?: number }).code);
  }
}
void main();
