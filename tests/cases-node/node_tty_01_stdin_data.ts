// process.stdin used as a stream: on("data"), setEncoding, end; when not a terminal, isTTY is undefined and setRawMode has no effect.
// process.stdout's isTTY / columns (both undefined when output is redirected to a file), write.
// In the test, standard input is a child process's pipe: first start a child process yourself and feed it what's to be read.
import { spawn } from "child_process";

// The child recognizes itself via an environment variable (can't guess from command-line arguments: guessing wrong would keep spawning forever)
if (process.env.TSN_TTY_TEST_CHILD === "1") {
  const chunks: string[] = [];
  process.stdin.setEncoding("utf8");
  console.log("child isTTY", process.stdin.isTTY, process.stdin.isRaw);
  process.stdin.on("data", (d: string) => {
    chunks.push(d);
  });
  process.stdin.on("end", () => {
    const text = chunks.join("");
    console.log("got", JSON.stringify(text), text.length);
  });
} else {
  console.log("stdout", process.stdout.isTTY, process.stdout.columns, process.stdout.rows);
  process.stdout.write("direct write\n");
  const isNode = process.execPath.endsWith("/node");
  const args = isNode ? ["--experimental-strip-types", "--no-warnings", process.argv[1]] : [];
  const env: Record<string, string> = { TSN_TTY_TEST_CHILD: "1", PATH: process.env.PATH ?? "" };
  const c = spawn(process.execPath, args, { env });
  let out = "";
  c.stdout.setEncoding("utf8");
  c.stdout.on("data", (d: string) => {
    out += d;
  });
  c.on("close", (code: number | null) => {
    process.stdout.write(out);
    console.log("code", code);
  });
  c.stdin.write("héllo\n");
  c.stdin.write("second line");
  c.stdin.end();
}
