// child_process.spawn: pipes beyond fd 2 (both ways), the parent's descriptors and inherited ones there, swapped outputs, argv0,
// timeout and an AbortSignal
import { execFile, spawn } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Duplex } from "node:stream";

async function text(s: any): Promise<string> {
  let t = "";
  for await (const c of s) t += c;
  return t;
}
async function main(): Promise<void> {
  {
    const c = spawn("/bin/sh", ["-c", "echo out; echo err >&2; echo three >&3; read x <&4; echo got $x >&4; exec 4>&- 3>&-; exit 3"], { stdio: ["ignore", "pipe", "pipe", "pipe", "pipe"] });
    console.log(c.stdio.length, c.stdin, c.stdio[3] instanceof Duplex, c.stdio[4] instanceof Duplex);
    (c.stdio[4] as Duplex).write("hello\n");
    const got = Promise.all([text(c.stdout), text(c.stderr), text(c.stdio[3]), text(c.stdio[4])]);
    const [code] = await once(c, "close");
    console.log(code, await got);
  }
  {
    // a large payload down fd 3, back up fd 4
    const c = spawn("/bin/sh", ["-c", "wc -c <&3 >&4"], { stdio: ["ignore", "ignore", "inherit", "pipe", "pipe"] });
    const closed = once(c, "close");
    (c.stdio[3] as Duplex).end(Buffer.alloc(3_000_000, 97));
    console.log((await text(c.stdio[4])).trim());
    await closed;
  }
  {
    const dir = mkdtempSync(join(tmpdir(), "fds-")), f = join(dir, "f");
    const fd = openSync(f, "w");
    const c = spawn("/bin/sh", ["-c", "echo five >&5; echo four >&4"], { stdio: ["ignore", "ignore", "ignore", "ignore", fd, fd] });
    console.log(c.stdio);
    await once(c, "close");
    closeSync(fd);
    console.log(JSON.stringify(readFileSync(f, "utf8")));
    const d = spawn("/bin/sh", ["-c", "echo to-stdout; echo to-stderr >&2"], { stdio: ["ignore", 2, 1] });
    await once(d, "close");
    rmSync(dir, { recursive: true });
  }
  {
    const c = spawn("/bin/sh", ["-c", "echo $0"], { argv0: "myname" });
    console.log(c.spawnfile, c.spawnargs, (await text(c.stdout)).trim());
  }
  {
    const c = spawn("sleep", ["5"], { timeout: 50, killSignal: "SIGKILL" });
    console.log(await once(c, "exit"));
  }
  {
    const ac = new AbortController();
    const c = spawn("sleep", ["5"], { signal: ac.signal });
    c.on("error", (e: any) => console.log(e.name, e.code, e.message, e.cause === ac.signal.reason));
    c.on("close", (code, sig) => console.log("closed", code, sig));
    ac.abort();
    await once(c, "close");
    execFile("sleep", ["5"], { signal: AbortSignal.abort() }, (e: any, out) => console.log(e.name, e.code, out === ""));
  }
  const bad = spawn("/no/such/file", [], { stdio: ["pipe", "pipe", "pipe", "pipe"] });
  bad.on("error", (e: any) => console.log(e.code, bad.pid));
  bad.on("close", (code) => console.log("close", code));
}
main();
