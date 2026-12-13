export {};
// signals on a terminal: ctrl+c in cooked mode is SIGINT (a listener overrides the default action, removing it restores
// it); a program killed while its terminal is in raw mode leaves the terminal restored
//@pty expect ready
//@pty send "\u0003"
//@pty expect second
//@pty signal SIGTERM
process.on("SIGINT", function onInt(sig: string) {
  console.log("got", sig);
  process.removeListener("SIGINT", onInt);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  console.log(`second ${process.stdin.isRaw}`);
});
process.stdin.resume();
console.log(`ready ${process.listenerCount("SIGINT")}`);
