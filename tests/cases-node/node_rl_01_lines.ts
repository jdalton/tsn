// readline: read the child process's output line by line (\n, \r\n, and a lone \r are all line endings; the final line without a newline also counts), iterating with for await.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
const child = spawn("sh", ["-c", "printf 'one\\ntwo\\r\\nthree\\rfour'"], { stdio: ["ignore", "pipe", "pipe"] });
const rl = createInterface({ input: child.stdout });
rl.on("line", (line) => console.log("line", JSON.stringify(line)));
rl.on("close", () => {
  console.log("rl close");
  const c2 = spawn("seq", ["1", "5"]);
  const rl2 = createInterface({ input: c2.stdout, crlfDelay: Infinity });
  (async () => {
    let n = 0;
    for await (const l of rl2) {
      n += Number(l);
      console.log("got", l);
    }
    console.log("sum", n);
  })();
});
