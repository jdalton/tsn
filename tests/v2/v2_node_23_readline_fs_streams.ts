// readline over streams (line endings across chunks, question / promises question with an output, write as input, close
// events, for await) and fs.createReadStream / createWriteStream (open / ready / bytes counts / errors), readline's cursor
// helpers writing to a Writable.
import { createReadStream, createWriteStream, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import * as readline from "node:readline";
import { createInterface } from "node:readline/promises";
import { PassThrough, Writable } from "node:stream";

function sink(): { w: Writable; text: () => string } {
  let s = "";
  const w = new Writable({
    write(chunk: any, _enc: string, cb: () => void) {
      s += String(chunk);
      cb();
    },
  });
  return { w, text: () => s };
}

async function main(): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "v2rl-"));
  // write stream: open / ready / finish / close, bytesWritten
  const file = join(dir, "a.txt");
  const ws = createWriteStream(file);
  ws.on("open", (fd: number) => console.log("ws open", typeof fd));
  ws.on("ready", () => console.log("ws ready"));
  ws.write("one\r\ntwo\rthree\n");
  ws.write(Buffer.from("fo"));
  ws.end("ur", () => console.log("ws end cb", ws.bytesWritten));
  await new Promise<void>((r) => ws.on("close", () => r()));
  console.log("file", JSON.stringify(readFileSync(file, "utf8")));

  // read stream + readline, for await
  const rs = createReadStream(file, { encoding: "utf8", highWaterMark: 4 });
  const rl = readline.createInterface({ input: rs, crlfDelay: Infinity });
  const lines: string[] = [];
  for await (const l of rl) lines.push(l);
  console.log("lines", JSON.stringify(lines), rs.bytesRead);

  // a missing file: error then close
  const missing = createReadStream(join(dir, "nope"));
  await new Promise<void>((r) => {
    missing.on("error", (e: NodeJS.ErrnoException) => console.log("error", e.code, e.syscall));
    missing.on("close", () => {
      console.log("missing closed");
      r();
    });
  });

  // question / prompt / line events over a PassThrough, output to a Writable
  const input = new PassThrough();
  const out = sink();
  const rl2 = readline.createInterface({ input, output: out.w });
  console.log("terminal", rl2.terminal);
  const events: string[] = [];
  rl2.on("pause", () => events.push("pause"));
  rl2.on("close", () => events.push("close"));
  rl2.question("name? ", (a: string) => {
    events.push("answer:" + a);
    rl2.setPrompt("$ ");
    rl2.prompt();
  });
  rl2.on("line", (l: string) => events.push("line:" + l));
  input.write("Ann\nx\r");
  input.write("\ny");
  rl2.write("z\n");
  input.end();
  await new Promise<void>((r) => setImmediate(r));
  console.log(JSON.stringify(events), JSON.stringify(out.text()), rl2.getPrompt());
  try {
    rl2.question("again?", () => {});
  } catch (e) {
    console.log((e as NodeJS.ErrnoException).code);
  }

  // readline/promises
  const input3 = new PassThrough();
  const out3 = sink();
  const rl3 = createInterface({ input: input3, output: out3.w });
  const p = rl3.question("first? ");
  input3.write("1st\n");
  console.log("promised", await p, JSON.stringify(out3.text()));
  rl3.close();
  await rl3.question("late").catch((e: NodeJS.ErrnoException) => console.log("late", e.code));

  // cursor helpers
  const out4 = sink();
  readline.cursorTo(out4.w, 3);
  readline.cursorTo(out4.w, 1, 2);
  readline.moveCursor(out4.w, -2, 1);
  readline.clearLine(out4.w, 0);
  readline.clearScreenDown(out4.w);
  console.log(JSON.stringify(out4.text()));
  rmSync(dir, { recursive: true });
}
main();
