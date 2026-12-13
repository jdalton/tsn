export {};
// process.exit while the terminal is in raw mode: the terminal gets its settings back; 'exit' runs first
//@pty expect ready
//@pty send "q"
process.stdin.setRawMode(true);
process.stdin.on("data", (d: Buffer) => {
  console.log(`key ${d.toString("hex")}`);
  process.exit(3);
});
process.on("exit", (c: number) => console.log(`exit event ${c} ${process.stdin.isRaw}`));
console.log("ready");
