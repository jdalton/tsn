// With a signal listener installed and the program kept alive only by a timer (no child process, no other descriptors waiting): the signal must still be delivered immediately,
// not wait until the timer expires. process.kill sends a signal to itself; killing a nonexistent process throws ESRCH.
const start = Date.now();
const long = setTimeout(() => console.log("long timer fired (wrong)"), 3000);
process.on("SIGINT", (sig: string) => {
  console.log("got", sig, Date.now() - start < 2000);
  clearTimeout(long);
});
process.once("SIGUSR2", () => console.log("usr2"));
setTimeout(() => {
  console.log("kill", process.kill(process.pid, "SIGUSR2"));
  setTimeout(() => process.kill(process.pid, 2), 50);
}, 20);
try {
  process.kill(999999999, 0);
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log(err.message, err.code, err.syscall, err.errno);
}
