// A child that cannot drain IPC. Keep the process alive until the parent explicitly
// terminates it, so no send can race a child that exited before the first write.
import { spawn } from "node:child_process";

function queued(manual: boolean): Promise<void> {
  const child = spawn("node", ["-e", "Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,15000)"],
    { stdio: ["ignore", "ignore", "ignore", "ipc"] });
  return new Promise<void>((done) => {
    const order: string[] = [], callbacks: string[] = [], errors: string[] = [];
    let exited = false, closed = false, disconnects = 0, tick = false, finished = false;
    function finish(): void {
      // The child's exit, write completions and peer EOF can occur in either order.
      if (finished || !tick || !exited || !disconnects || (!manual && !closed) || callbacks.length < 2) return;
      finished = true;
      console.log(manual ? "local" : "peer", order.join(","), callbacks.join(","), errors.join(","),
        child.connected, child.channel === null, disconnects);
      done();
    }
    child.on("error", (e: any) => { errors.push(e.code); });
    child.on("spawn", () => { order.push("spawn"); });
    child.on("disconnect", () => {
      disconnects++;
      if (manual) {
        order.push("disconnect");
        child.kill("SIGKILL");
      }
      finish();
    });
    child.on("exit", () => {
      exited = true;
      finish();
    });
    child.on("close", () => {
      closed = true;
      finish();
    });
    child.send("small", (e) => order.push("small=" + e));
    const first = child.send("x".repeat(2000000), (e) => {
      callbacks.push("first=" + e);
      finish();
    });
    const second = child.send("queued", (e) => {
      callbacks.push("second=" + e);
      finish();
    });
    child.send("without a callback");
    console.log("accepted", first, second);
    if (manual) child.disconnect();
    else child.kill("SIGKILL");
    order.push("returned");
    process.nextTick(() => {
      order.push("tick");
      tick = true;
      // Rescue a broken implementation waiting for the child to read, and expose the wrong event order.
      if (manual && !disconnects) child.kill("SIGKILL");
      finish();
    });
  });
}

async function run(): Promise<void> {
  await queued(true);
  await queued(false);
  // A failed spawn never accepted a write. Submission errors are delivered asynchronously.
  const child = spawn("/no/such/path", [], { stdio: ["ignore", "ignore", "ignore", "ipc"] });
  const errors: string[] = [];
  child.on("error", (e: any) => errors.push(e.code));
  child.send("failed", (e: any) => errors.push("callback=" + e.code + "/" + e.syscall));
  child.send("also failed");
  errors.push("returned");
  child.on("close", () => console.log("missing", errors.join(",")));
}
run();
