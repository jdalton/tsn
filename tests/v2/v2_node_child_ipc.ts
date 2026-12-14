// The parent is compiled by tsn. The child is always a real Node process, using its built-in JSON IPC.
import { spawn, spawnSync } from "node:child_process";

function failure(fn: () => void): void {
  try {
    fn();
    console.log("did not throw");
  } catch (e: any) {
    console.log(e.name, e.code);
  }
}
failure(() => spawn("node", [], { stdio: ["ignore", "ipc", "ignore", "ipc"] }));
failure(() => spawnSync("node", [], { stdio: ["ignore", "ignore", "ignore", "ipc"] }));

failure(() => spawn("node", [], { stdio: ["ignore", "ignore", "ignore", "ipc"], serialization: "invalid" as any }));

const child = spawn("node", ["-e", `
  process.send({ ready: process.connected, tag: process.env.TAG });
  process.on("message", (m) => {
    process.send(m, () => { if (m === false) process.disconnect(); });
  });
`], { env: { PATH: process.env.PATH, TAG: "test" }, stdio: ["ignore", "pipe", "inherit", "ignore", "ipc"] });
console.log(child.connected, child.stdio.length, child.stdio[4] === null, typeof child.channel?.ref);
child.channel?.unref();
child.channel?.ref();
failure(() => child.send(undefined as any));
failure(() => child.send(1n as any));
failure(() => child.send("bad", {} as any));
const circular: any = {};
circular.self = circular;
failure(() => child.send(circular));
const big = "é🌏漢".repeat(150000);
const got: string[] = [];
const callbacks: string[] = [];
let exits = 0;
let disconnects = 0;
child.on("message", (message: any) => {
  if (message?.ready) {
    console.log("ready", message.tag);
    console.log("backpressure", child.send(big, (err) => callbacks.push("big " + err)));
    child.send({ lines: "a\nb", nested: [null, 123, "🙂"] }, (err) => callbacks.push("small " + err));
    child.send(false);
  } else if (typeof message === "string") got.push(message === big ? "large" : "corrupt");
  else got.push(JSON.stringify(message));
});
child.on("disconnect", () => { disconnects++; });
child.on("exit", () => { exits++; });
child.on("close", (code) => {
  console.log("close", code, child.connected, child.channel === null, exits, disconnects);
  console.log(got.join("|"), callbacks.join("|"));
  console.log("after", child.send("closed", (err: any) => console.log("callback", err.code)));
  child.on("error", (e: any) => console.log("error", e.code));
  child.disconnect();
  child.send("closed");
});
