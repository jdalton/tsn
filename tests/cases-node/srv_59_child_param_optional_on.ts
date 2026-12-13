// listeners are consts of `(chunk: Buffer) => void` attached with `on?.` and removed with `off?.`.
import { spawn, type ChildProcess } from "node:child_process";

function guard(child: ChildProcess): void {
  const events: { kind: string; chunk: Buffer }[] = [];
  const hold = (kind: string, chunk: Buffer) => {
    events.push({ kind, chunk });
  };
  const onStdout = (chunk: Buffer) => hold("stdout", chunk);
  const onStderr = (chunk: Buffer) => hold("stderr", chunk);
  const never = (chunk: Buffer) => hold("never", chunk);
  child.stdout?.on?.("data", never);
  child.stdout?.off?.("data", never);
  child.stdout?.on?.("data", onStdout);
  child.stderr?.on?.("data", onStderr);
  child.on("close", (code) => {
    child.stdout?.off?.("data", onStdout);
    child.stderr?.off?.("data", onStderr);
    console.log("closed", code, events.map((e) => `${e.kind}:${e.chunk.toString().trim()}`).sort().join(" "));
  });
}
guard(spawn("sh", ["-c", "printf 'hi\\n'; printf 'err\\n' 1>&2"], { stdio: ["pipe", "pipe", "pipe"] }));
