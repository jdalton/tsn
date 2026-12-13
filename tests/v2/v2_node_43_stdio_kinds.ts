export {};
// process.stdin / stdout / stderr for each kind of descriptor: the program runs itself as a child with stdin from
// /dev/null, a pipe or an inherited file, stdout / stderr to pipes or a file (spawnSync), and reports what it sees
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

if (process.env.V2_STDIO_CHILD) {
  const d = (s: any) => [s.constructor.name, s.fd, s.isTTY, s.readable, s.writable, s._type].join(",");
  console.log("in", d(process.stdin));
  console.log("out", d(process.stdout));
  process.stderr.write("err " + d(process.stderr) + "\n");
  let got = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (c: string) => { got += c; });
  process.stdin.on("end", () => {
    process.stdout.write("stdin " + JSON.stringify(got) + "\n");
  });
} else {
  const env = { ...process.env, V2_STDIO_CHILD: "1" };
  const args = process.argv.slice(1);
  const run = (label: string, stdio: any, input?: string) => {
    const r = spawnSync(process.execPath, args, { env, stdio, input, encoding: "utf8" });
    console.log("==", label, r.status, r.signal);
    console.log(r.stdout);
    console.log(r.stderr);
  };
  run("ignore", ["ignore", "pipe", "pipe"]);
  run("pipe", ["pipe", "pipe", "pipe"], "hello\n");
  // stdin closed; stdin a Unix socket (sh's here-string is a file or pipe; a socketpair comes from python3)
  const sh = (label: string, script: string) => {
    const r = spawnSync("sh", ["-c", script, process.execPath, ...args], { env, encoding: "utf8" });
    console.log("==", label, r.status, r.signal);
    console.log(r.stdout);
    console.log(r.stderr);
  };
  sh("closed", 'exec "$0" "$@" <&-');
  sh("socket", 'exec python3 -c "import socket,os,sys; a,b=socket.socketpair(); a.sendall(b\'sock\\n\'); a.close(); os.dup2(b.fileno(),0); os.execv(sys.argv[1], sys.argv[1:])" "$0" "$@"');
  const f = path.join(os.tmpdir(), `v2stdio-${process.pid}.txt`);
  fs.writeFileSync(f, "from a file\n");
  const fd = fs.openSync(f, "r");
  run("file", [fd, "pipe", "pipe"]);
  fs.closeSync(fd);
  const o = fs.openSync(f, "w");
  const r = spawnSync(process.execPath, args, { env, stdio: ["ignore", o, o] });
  fs.closeSync(o);
  console.log("== to file", r.status);
  console.log(fs.readFileSync(f, "utf8"));
  fs.unlinkSync(f);
}
