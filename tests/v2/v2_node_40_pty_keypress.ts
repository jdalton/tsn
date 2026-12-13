export {};
// readline.emitKeypressEvents on a raw terminal: keys and escape sequences decoded into 'keypress' (s, key); a lone ESC
// is reported after the escape timeout; ctrl+c ends
//@pty expect ready
//@pty send "a"
//@pty expect key
//@pty send "Z\r\t\u007f"
//@pty expect backspace
//@pty send "\u001b[A\u001b[1;5C\u001bOP\u001b[24;2~\u001b[3~"
//@pty expect delete
//@pty send "\u001b[200~"
//@pty expect paste-start
//@pty send "\u001b"
//@pty expect escape
//@pty send "\u001bx"
//@pty expect "x"
//@pty send "日本"
//@pty expect 本
//@pty send "\u0003"
import * as readline from "node:readline";

readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.on("keypress", (s: string | undefined, key: any) => {
  console.log(`key ${JSON.stringify(s)} ${JSON.stringify(key)}`);
  if (key.ctrl && key.name === "c") {
    process.stdin.setRawMode(false);
    process.stdin.pause();
  }
});
console.log(`ready ${process.stdin.listenerCount("data")}`);
