// process as an emitter: prependListener / prependOnceListener run before the listeners already registered (for signals and for "exit"),
// a once listener runs once, removeAllListeners() with no argument clears every event, rawListeners() hands back the registered
// functions (a once one wrapped in a "call once then remove" function), and process.title reads back what was assigned.
process.on("exit", (code: number) => console.log("exit A", code));
process.prependListener("exit", (code: number) => console.log("exit B (prepended)", code));
process.on("exit", () => console.log("exit C"));
process.once("exit", () => console.log("exit D (once)"));

function handler(sig: string): void {
  console.log("sigint", sig, process.listenerCount("SIGINT"));
}
process.on("SIGINT", handler);
process.prependListener("SIGINT", (sig: string) => console.log("sigint first", sig));
process.prependOnceListener("SIGUSR2", (sig: string) => console.log("usr2 once, first", sig));
process.on("SIGUSR2", () => console.log("usr2 second"));

console.log("counts", process.listenerCount("SIGINT"), process.listenerCount("SIGUSR2"), process.listenerCount("exit"));
console.log("raw", process.rawListeners("SIGINT").length, process.rawListeners("SIGTERM").length);

// raws of a once listener: calling the wrapper removes the listener and then calls the original function
const rawExit = process.rawListeners("exit");
console.log("raw exit count", rawExit.length);

console.log("title", process.title);
process.title = "pi-test";
console.log("title", process.title);

// a signal delivered to itself: the prepended listener runs first, the once one only once
process.kill(process.pid, "SIGUSR2");
process.kill(process.pid, "SIGUSR2");
process.kill(process.pid, "SIGINT");

setTimeout(() => {
  console.log("after signals", process.listenerCount("SIGUSR2"), process.listenerCount("SIGINT"));
  process.removeAllListeners();
  console.log("after removeAllListeners", process.listenerCount("SIGINT"), process.listenerCount("exit"));
  setTimeout(() => console.log("done"), 20);
}, 50);
