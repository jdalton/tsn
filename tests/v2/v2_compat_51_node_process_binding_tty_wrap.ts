// process.binding("tty_wrap") (Node's deprecated binding access): readline-sync reads its TTY when it loads (fengari loads
// readline-sync), and v2 had no process.binding ("TypeError: process.binding is not a function")
import process from "node:process";
const p: any = process;
const d = Object.getOwnPropertyDescriptor(p, "binding")!;
console.log(typeof p.binding, p.binding.length, p.binding.name, d.writable, d.enumerable, d.configurable);
const tw = p.binding("tty_wrap");
console.log(JSON.stringify(Object.keys(tw)), tw.UV_TTY_MODE_NORMAL, tw.UV_TTY_MODE_IO, tw.UV_TTY_MODE_RAW_VT);
console.log(typeof tw.TTY, tw.TTY.name, typeof tw.TTY.prototype.getWindowSize, typeof tw.TTY.prototype.setRawMode);
console.log(tw.isTTY(99999), tw.isTTY(1000), p.binding("tty_wrap") === tw);
const TTY = p.binding("tty_wrap").TTY;   // as readline-sync takes it
console.log(typeof TTY);
