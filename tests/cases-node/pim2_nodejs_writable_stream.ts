// NodeJS.WritableStream in an options type, handed to readline (pi's utils/terminal-question.ts): represented by lib/classes/stream.ts's
// Writable (src/codegen/nodestream.rs). Here only the prompt goes out (no input is read: stdin is closed at once).
import { createInterface } from "node:readline/promises";

function say(message: string, options: { output: NodeJS.WritableStream; tag: string }): void {
  options.output.write(`${options.tag}: ${message}\n`);
}

async function ask(message: string, options: { output: NodeJS.WritableStream }): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: options.output });
  try {
    return await rl.question(message);
  } catch {
    return "(no answer)";
  } finally {
    rl.close();
  }
}

say("hello", { output: process.stdout, tag: "out" });
const streams: NodeJS.WritableStream[] = [process.stdout];
for (const s of streams) s.write("listed\n");
void ask;
