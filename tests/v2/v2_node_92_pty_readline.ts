// readline on a terminal: line editing, history, wrapping, wide characters, completion, undo, a hidden prompt (output that drops
// everything), a y/N confirmation through readline/promises, Ctrl+C
//@pty size 24x10
//@pty expect name?
//@pty send "helo"
//@pty expect helo
//@pty send "\u001b[D"
//@pty sleep 60
//@pty send "l"
//@pty sleep 60
//@pty send "\u0005!"
//@pty sleep 60
//@pty send "\u0001"
//@pty sleep 60
//@pty send "\u000b"
//@pty sleep 60
//@pty send "\u0019\u0019"
//@pty sleep 60
//@pty send "\u001f"
//@pty sleep 60
//@pty send "\r"
//@pty expect answer 1
//@pty send "日本語 wide text that wraps the line"
//@pty sleep 60
//@pty send "\u0017"
//@pty sleep 60
//@pty send "\u007f\u007f"
//@pty sleep 60
//@pty send "\u001b[1;5D"
//@pty sleep 60
//@pty send "X\r"
//@pty expect answer 2
//@pty send "\u001b[A"
//@pty sleep 60
//@pty send "\u001b[A"
//@pty sleep 60
//@pty send "\u001b[B"
//@pty sleep 60
//@pty send "\r"
//@pty expect answer 3
//@pty send "al"
//@pty sleep 60
//@pty send "\t"
//@pty sleep 60
//@pty send "\t"
//@pty sleep 60
//@pty send "p\t"
//@pty sleep 60
//@pty send "\r"
//@pty expect answer 4
//@pty send "two\rlines\r"
//@pty expect closed
//@pty expect token:
//@pty send "sk_secret\u007fT\r"
//@pty expect sure?
//@pty send "y\r"
//@pty expect confirmed
//@pty expect again?
//@pty send "\u0003"
//@pty expect rejected
import * as readline from "node:readline";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { once } from "node:events";

const words = ["alpha", "alps", "beta"];
async function main(): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "\u001b[32mtsn\u001b[0m> ",
    completer: (line: string) => [words.filter((w) => w.startsWith(line)), line],
  });
  console.log(rl.terminal, rl.getPrompt() !== "", process.stdin.isRaw, rl.cursor, rl.line === "");
  const ask = (q: string) => new Promise<string>((r) => rl.question(q, r));
  for (let i = 1; i <= 4; i++) console.log(`answer ${i}`, JSON.stringify(await ask("name? ")));
  rl.prompt();
  let n = 0;
  rl.on("line", (l: string) => {
    console.log("line", l);
    if (++n === 2) rl.close();
  });
  rl.on("history", (h: string[]) => console.log("history", h.length));
  await once(rl, "close");
  console.log("closed", process.stdin.isRaw);
  try { rl.prompt(); } catch (e: any) { console.log(e.code, e.message); }

  const muted = new Writable({ write(_c: any, _e: any, cb: () => void) { cb(); } });
  const hidden = readline.createInterface({ input: process.stdin, output: muted, terminal: true });
  const token = await new Promise<string>((resolve) => {
    hidden.once("line", (l: string) => { resolve(l.trim()); hidden.close(); });
    hidden.once("close", () => resolve(""));
    // The PTY driver may type as soon as the prompt appears. Enable raw mode and subscribe first.
    process.stdout.write("token: ");
  });
  console.log("\nread", token.length, token.endsWith("eT"));

  const p = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await p.question("sure? ");
    console.log("confirmed", /^y(es)?$/i.test(answer.trim()));
  } finally {
    p.close();
  }
  const q = createInterface({ input: process.stdin, output: process.stdout });
  q.on("close", () => console.log("\nclose event"));
  try {
    await q.question("again? ");
  } catch (e: any) {
    console.log("rejected", e.name, e.code, e.message, "cause" in e);
  }
}
main();
