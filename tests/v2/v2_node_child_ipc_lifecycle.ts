// Both directions of disconnect and an early exit with queued writes. Avoid relying on exit vs. EOF timing.
import { spawn } from "node:child_process";

function exchange(slot: number): Promise<void> {
  const stdio: ("ignore" | "ipc")[] = ["ignore", "ignore", "ignore", "ignore"];
  stdio[slot] = "ipc";
  const cp = spawn("node", ["-e", `
    process.on("message", m => {
      process.send(m);
      process.send({ cmd: "NODE_READY" });
    });
    process.on("disconnect", () => { process.exitCode = 7; });
  `], { stdio, serialization: "json" });
  return new Promise<void>((done) => {
    let count = 0;
    let message = "";
    // The first message must be buffered even without a listener.
    cp.on("internalMessage", (m) => {
      cp.on("message", (value, handle) => {
        message = [m.cmd, value, typeof handle].join("/");
        // Let Node finish draining its pending messages before clearing channel.
        process.nextTick(() => {
          cp.disconnect();
          console.log(slot, cp.stdio[slot], cp.connected, cp.channel === null);
        });
      });
    });
    cp.on("disconnect", () => { count++; });
    cp.on("exit", (code) => {
      console.log(slot, message, code, count);
      done();
    });
    console.log("send", cp.send("ok", undefined, { keepOpen: false }));
  });
}
async function run(): Promise<void> {
  for (let i = 0; i < 4; i++) await exchange(i);
  await new Promise<void>((done) => {
    const bad = spawn("/no/such/path", [], { stdio: ["ignore", "ignore", "ignore", "ipc"] });
    bad.on("error", (e: any) => console.log("missing", e.code, bad.pid));
    bad.on("close", (code) => {
      console.log("closed", code, bad.connected, bad.channel === null);
      done();
    });
  });
  const c = spawn("node", ["-e", "process.exit(17)"], { stdio: ["ignore", "ignore", "ignore", "ipc"] });
  let callbacks = 0;
  let disconnects = 0;
  c.on("disconnect", () => { disconnects++; });
  c.on("close", (code) => {
    setImmediate(() => console.log("early", code, c.connected, c.channel === null, callbacks, disconnects));
  });
  c.send("x".repeat(2000000), () => { callbacks++; });
  c.send("next", () => { callbacks++; });
}
run();
