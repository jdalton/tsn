export {};
// FORCE_COLOR wins over a dumb terminal: FORCE_COLOR=1 is 16 colors, so console colors again
//@pty env TERM=dumb
//@pty env FORCE_COLOR=1
console.log({ a: 1, s: "str" }, [true]);
console.log(process.stdout.getColorDepth(), process.stdout.hasColors());
