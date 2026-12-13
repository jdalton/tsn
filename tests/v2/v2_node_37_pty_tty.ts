export {};
// process.stdout / stdin on a terminal: tty.WriteStream (size, colors, cursor control, 'resize' on SIGWINCH) and
// tty.ReadStream (raw mode, utf8 'data', pause lets the process exit with the terminal restored)
//@pty size 80x24
//@pty expect ready
//@pty send "ab"
//@pty expect data
//@pty resize 100x30
//@pty expect resize
//@pty send "é"
//@pty expect data
//@pty send "\u0003"
import * as tty from "node:tty";

const out = process.stdout;
const inp = process.stdin;
const S = (...a: unknown[]): string => a.map((x) => JSON.stringify(x)).join(" ");
console.log(S(out.isTTY, out.columns, out.rows, out.getWindowSize(), inp.isTTY, inp.isRaw, tty.isatty(0), tty.isatty(1)));
console.log(S(out.getColorDepth(), out.hasColors(), out.hasColors(2 ** 24), out instanceof tty.WriteStream, inp instanceof tty.ReadStream));
out.cursorTo(5);
out.cursorTo(2, 3);
out.moveCursor(1, -1);
out.clearLine(0);
out.clearLine(-1);
out.clearScreenDown();
out.write("\n");
inp.setRawMode(true);
inp.setEncoding("utf8");
out.on("resize", () => {
  console.log(`resize ${out.columns} ${out.rows}`);
});
inp.on("data", (d: string) => {
  console.log(`data ${JSON.stringify(d)} ${inp.isRaw}`);
  if (d === "\u0003") {
    inp.setRawMode(false);
    inp.pause();
    console.log(`bye ${inp.isRaw}`);
  }
});
console.log(`ready ${inp.isRaw}`);
