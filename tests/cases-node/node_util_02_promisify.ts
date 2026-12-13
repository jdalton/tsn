// util.promisify(exec / execFile)(...): the result is { stdout, stderr }, rejects on error with code, stdout, stderr on the error.
import { promisify } from "node:util";
import * as util from "util";
import { exec, execFile } from "node:child_process";
import type { ExecException } from "node:child_process";

async function main(): Promise<void> {
  const r1 = await promisify(exec)("echo hello; echo oops 1>&2");
  console.log(JSON.stringify(r1.stdout), JSON.stringify(r1.stderr));
  const r2 = await util.promisify(execFile)("printf", ["%s-%s", "a", "b"]);
  console.log(r2.stdout);
  try {
    await promisify(exec)("echo partial; exit 3");
  } catch (e) {
    const err = e as ExecException;
    console.log("failed", err.code, JSON.stringify(err.stdout), JSON.stringify(err.stderr), err.message.split("\n")[0], err.cmd);
  }
  const r3 = await promisify(execFile)("pwd", { cwd: "/tmp" });
  console.log(r3.stdout.trim());
}
main();
