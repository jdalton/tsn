// process as an emitter: exit / beforeExit (re-armed once by new work), signals sent to itself (each delivery counted, prepended and
// once listeners), process.kill errors, and process.exitCode set by an exit listener.
let rounds = 0;
process.on("beforeExit", (code: number) => {
  console.log("beforeExit", code, rounds);
  if (rounds++ === 0) setTimeout(() => console.log("more work"), 1);
});
process.on("exit", (code: number) => {
  console.log("exit", code, process.exitCode);
  process.exitCode = 3;
});
process.prependOnceListener("exit", () => console.log("exit first (once)"));

const seen: string[] = [];
const onUsr1 = (sig: string) => seen.push("a:" + sig);
process.on("SIGUSR1", onUsr1);
process.prependListener("SIGUSR1", (sig: string) => seen.push("p:" + sig));
process.once("SIGUSR2", (sig: string) => seen.push("once:" + sig));
console.log("counts", process.listenerCount("SIGUSR1"), process.listenerCount("SIGUSR2"), process.listenerCount("exit"));
console.log("names", process.eventNames().join(","));
console.log("raw", process.rawListeners("exit").length, process.listeners("SIGUSR1")[1] === onUsr1);

console.log("kill", process.kill(process.pid, "SIGUSR1"));
process.kill(process.pid, "SIGUSR1");
process.kill(process.pid, "SIGUSR2");
process.kill(process.pid, 12);
console.log("sync", seen.length);

try {
  process.kill(999999999, 0);
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.message, err.code, err.syscall, err.errno);
}
try {
  process.kill(process.pid, "SIGNOPE");
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.name, err.code, err.message);
}
try {
  process.on("exit", 42 as any);
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}

setTimeout(() => {
  console.log("seen", seen.join(" "));
  process.off("SIGUSR1", onUsr1);
  console.log("after off", process.listenerCount("SIGUSR1"), process.listenerCount("SIGUSR2"));
  process.removeAllListeners("SIGUSR1");
  console.log("names", process.eventNames().join(","));
}, 50);
