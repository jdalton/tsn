// Output written before the process is killed by a signal is not lost: the child prints two lines, then sends itself SIGINT (whose
// default action ends the process), and the parent reads the child's whole standard output. A compiled program used to lose the
// buffered lines (its C runtime died from the default disposition without flushing stdio); Node keeps them.
// The child recognizes itself through an environment variable (the command line keeps spawning otherwise: in Node the child
// gets the script path as argv[1], a compiled program has none).
import { spawn } from "node:child_process";

if (process.env.TSN_NODEAPI_CHILD === "1") {
  console.log("first line from the child");
  process.stdout.write("second line, written before the signal\n");
  process.kill(process.pid, "SIGINT");
  setTimeout(() => console.log("not reached"), 100);
} else {
  const isNode = process.execPath.endsWith("/node");
  const args = isNode ? ["--experimental-strip-types", "--no-warnings", process.argv[1]] : [];
  const env: Record<string, string> = { TSN_NODEAPI_CHILD: "1", PATH: process.env.PATH ?? "" };
  const child = spawn(process.execPath, args, { env });
  let out = "";
  child.stdout.on("data", (b: Buffer) => {
    out += b.toString();
  });
  let err = "";
  child.stderr.on("data", (b: Buffer) => {
    err += b.toString();
  });
  child.on("close", (code: number | null, signal: string | null) => {
    console.log("child output:", JSON.stringify(out));
    console.log("child stderr empty:", err === "");
    console.log("child ended by", signal, "exit code", code);
  });
}
