import { spawn } from "node:child_process";
const main = async (): Promise<void> => {
  for (const [cmd, opt] of [["/no/such/command", {}], ["/bin/cat", { cwd: "/no/such/dir" }], ["/no/such/command", { stdio: ["ignore", "pipe", "inherit"] }], ["/bin/cat", { stdio: "overlapped" }]] as [string, any][]) {
    const c = spawn(cmd, [], opt);
    console.log(cmd, JSON.stringify(opt), c.stdin === null, c.stdout === null, c.stderr === null, c.stdio.length, c.stdio.map((s) => s === null), c.pid === undefined);
    await new Promise<void>((done) => {
      c.on("error", (e: any) => console.log("error", e.code, e.message, e.path, e.syscall));
      c.on("close", (code, sig) => { console.log("close", code, sig); done(); });
      c.stdout?.on("data", (d) => console.log("data", String(d)));
      c.stdin?.on("error", (e: any) => console.log("stdin", e.code));
      c.stdin?.end("hello");
    });
  }
};
main();
