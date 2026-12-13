// process.on("exit") / once / removeListener / listenerCount: listeners run in order with the exit code after the event loop drains;
// at a normal end process.exitCode stays undefined inside them; a listener may set process.exitCode (here back to 0).
process.on("exit", (code) => {
  console.log("exit 1", code, process.exitCode);
});
process.once("exit", (code: number) => {
  console.log("exit 2", code);
  process.exitCode = 0;
});
const never = () => console.log("never");
process.on("exit", never);
process.removeListener("exit", never);
console.log("count", process.listenerCount("exit"));
setTimeout(() => console.log("timer"), 5);
console.log("main");
