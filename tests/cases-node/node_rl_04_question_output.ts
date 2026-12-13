// readline with output: question's prompt is written to output and the answer goes to the callback; readline/promises's question returns a Promise;
// prompt / setPrompt; when output isn't a terminal, terminal is false. Standard input is fed through a child process's pipe (the child recognizes itself via an environment variable).
import { spawn } from "child_process";
import * as readline from "readline";
import { createInterface } from "node:readline/promises";

async function child(): Promise<void> {
  const mode = process.env.TSN_RL_MODE;
  if (mode === "cb") {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    console.log("terminal", rl.terminal);
    rl.question("name? ", (name: string) => {
      console.log("hello " + name);
      rl.setPrompt("cmd> ");
      rl.prompt();
      rl.on("line", (line: string) => {
        console.log("line " + JSON.stringify(line));
        if (line === "quit") rl.close();
        else rl.prompt();
      });
    });
    rl.on("close", () => {
      console.log("closed");
    });
  } else {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const a = await rl.question("first? ");
    const b = await rl.question("second? ");
    console.log("answers", JSON.stringify(a), JSON.stringify(b));
    rl.close();
  }
}

function run(mode: string, input: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const isNode = process.execPath.endsWith("/node");
    const args = isNode ? ["--experimental-strip-types", "--no-warnings", process.argv[1]] : [];
    const env: Record<string, string> = { TSN_RL_CHILD: "1", TSN_RL_MODE: mode, PATH: process.env.PATH ?? "" };
    const c = spawn(process.execPath, args, { env });
    let out = "";
    c.stdout.setEncoding("utf8");
    c.stdout.on("data", (d: string) => {
      out += d;
    });
    c.on("close", (code: number | null) => {
      console.log("--- " + mode + " (exit " + code + ")");
      process.stdout.write(out);
      resolve();
    });
    c.stdin.write(input);
    c.stdin.end();
  });
}

async function main(): Promise<void> {
  if (process.env.TSN_RL_CHILD === "1") {
    await child();
    return;
  }
  await run("cb", "Ann\nls -l\n\nquit\nignored\n");
  await run("promises", "one\ntwo\n");
}
main();
