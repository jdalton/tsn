// exec / execFile callbacks: exit code not 0, missing command, killed by timeout, normal completion; a callback with only two parameters also works.
import { exec, execFile, type ExecFileException } from "node:child_process";
exec("echo out; echo err >&2; exit 2", (e, o, s) => {
  console.log(e ? [e.message, e.code, e.killed, e.signal, e.cmd].join("|") : "null", JSON.stringify(o), JSON.stringify(s));
  execFile("nope-x", ["a"], (e: ExecFileException | null, o: string, s: string) => {
    console.log(e ? [e.message, e.code, e.errno, e.killed, e.signal, e.cmd, e.path].join("|") : "null", JSON.stringify(o), JSON.stringify(s));
    execFile("sleep", ["3"], { timeout: 100 }, (e, o, s) => {
      console.log(e ? [e.message, e.code, e.killed, e.signal, e.cmd].join("|") : "null");
      const c = exec("echo ok", (e, o) => console.log(e === null, o));
      console.log(typeof c.pid);
    });
  });
});
