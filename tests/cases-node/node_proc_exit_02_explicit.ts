// process.exit(code) runs the "exit" listeners with that code (process.exitCode is set to it); process.exit() inside a listener
// exits at once with the new code and the remaining listeners do not run.
process.on("exit", (code) => {
  console.log("exit", code, process.exitCode);
  process.exit(0);
});
process.on("exit", () => {
  console.log("not reached");
});
console.log("before");
process.exit(4);
