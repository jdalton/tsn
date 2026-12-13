export {};
// process.stdout / stderr as streams when they are not terminals (v2-try runs the program with stdout in a file):
// Node's SyncWriteStream, synchronous writes in order with console.log; tty.isatty; tty.WriteStream refuses a file;
// getColorDepth / hasColors by Node's environment rules
import { Writable } from "node:stream";
import * as tty from "node:tty";

console.log("a");
process.stdout.write("b\n");
console.log("c");
process.stdout.write(Buffer.from("d\n"), () => console.log("write callback"));
console.log("e");
const out = process.stdout as any;
console.log(process.stdout instanceof Writable, out._type, out._isStdio, process.stdout.isTTY, process.stdout.writable);
console.log(typeof process.stdout.on, process.stdout.fd, process.stderr.fd, process.stdout.writableLength);
console.log(tty.isatty(1), tty.isatty(-1), tty.isatty(1.5), tty.isatty("1" as any));
try {
  new tty.WriteStream(1);
} catch (e: any) {
  console.log(e.name, e.code, e.message);
}
try {
  new tty.WriteStream(-1);
} catch (e: any) {
  console.log(e.name, e.code, e.message);
}
const envs: Record<string, string>[] = [
  {}, { TERM: "xterm-256color" }, { COLORTERM: "truecolor" }, { NO_COLOR: "1", TERM: "xterm" }, { FORCE_COLOR: "0" },
  { FORCE_COLOR: "2" }, { CI: "1", GITHUB_ACTIONS: "1" }, { CI: "1" }, { TERM: "screen" }, { TERM: "dumb" }, { TMUX: "1" },
  { TERM_PROGRAM: "iTerm.app", TERM_PROGRAM_VERSION: "3.1" }, { TERM_PROGRAM: "iTerm.app", TERM_PROGRAM_VERSION: "2.9" },
  { TERM: "xterm-kitty" }, { COLORTERM: "yes" }, { TERM: "con80x25" }, { TERM: "Linux" }, { TEAMCITY_VERSION: "10.1" },
];
for (const env of envs) {
  const p = tty.WriteStream.prototype;
  console.log(JSON.stringify(env), p.getColorDepth(env), p.hasColors(env), p.hasColors(256, env), p.hasColors(2 ** 24, env));
}
try {
  tty.WriteStream.prototype.hasColors(1);
} catch (e: any) {
  console.log(e.code, e.message);
}
process.stdout.on("finish", () => console.log("finish?"));
process.stdout.write("last\n");
