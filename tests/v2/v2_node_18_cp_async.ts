// child_process async API (v2): spawn with pipes and events, exec / execFile callbacks, errors, kill, promisify(exec)
import { spawn, exec, execFile } from "node:child_process";
import { promisify } from "node:util";

const events: string[] = [];
const c = spawn("sh", ["-c", "read x; echo got:$x; echo err >&2; exit 3"]);
let out = "";
c.stdout!.setEncoding("utf8");
c.stdout!.on("data", (d: string) => (out += d));
c.stderr!.on("data", (d: Buffer) => events.push("stderr " + d.toString().trim()));
c.on("spawn", () => events.push("spawn"));
c.on("exit", (code, sig) => events.push(`exit ${code} ${sig}`));
c.on("close", (code, sig) => {
  events.push(`close ${code} ${sig}`);
  console.log(JSON.stringify(out), events.join(" | "), c.exitCode, c.signalCode, typeof c.pid, c.spawnfile, c.spawnargs.join(","));
  step2();
});
c.stdin!.write("hello\n");
c.stdin!.end();

function step2(): void {
  exec("echo out; echo oops 1>&2", (err, stdout, stderr) => {
    console.log("exec", err, JSON.stringify(stdout), JSON.stringify(stderr));
    exec("echo partial; exit 4", (err2, stdout2) => {
      const e = err2 as Error & { code?: number; killed?: boolean; signal?: string; cmd?: string };
      console.log("exec fail", e.message.split("\n")[0], e.code, e.killed, e.signal, e.cmd, JSON.stringify(stdout2));
      execFile("printf", ["%s-%s", "a", "b"], (err3, stdout3) => {
        console.log("execFile", err3, stdout3);
        execFile("/no/such/binary", (err4) => {
          const e4 = err4 as Error & { code?: string; errno?: number; syscall?: string; path?: string; spawnargs?: string[]; cmd?: string };
          console.log("enoent", e4.message, e4.code, e4.errno, e4.syscall, e4.path, JSON.stringify(e4.spawnargs), e4.cmd);
          step3();
        });
      });
    });
  });
}

function step3(): void {
  const s = spawn("sleep", ["5"]);
  s.on("exit", (code, sig) => {
    console.log("killed", code, sig, s.killed, s.signalCode);
    const bad = spawn("/no/such/thing", ["x"]);
    bad.on("error", (e: Error & { code?: string }) => console.log("spawn error", e.message, e.code));
    bad.on("close", (code) => {
      console.log("bad close", code, bad.pid);
      step4();
    });
  });
  setTimeout(() => console.log("kill sent", s.kill()), 20);
}

async function step4(): Promise<void> {
  const r = await promisify(exec)("echo hi; echo there >&2");
  console.log("promisified", JSON.stringify(r.stdout), JSON.stringify(r.stderr));
  try {
    await promisify(execFile)("sh", ["-c", "echo x; exit 2"]);
  } catch (e) {
    const err = e as Error & { code?: number; stdout?: string };
    console.log("promisified fail", err.code, JSON.stringify(err.stdout));
  }
  const big = await promisify(exec)("head -c 200000 /dev/zero | tr '\\0' a");
  console.log("big", big.stdout.length);
  exec("head -c 100 /dev/zero", { maxBuffer: 10 }, (err, stdout) => {
    const e = err as Error & { code?: string };
    console.log("maxBuffer", e.name, e.code, e.message, (stdout as string).length);
  });
}
