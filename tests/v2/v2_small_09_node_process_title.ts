export {};
// process.title reads back what was assigned; before any assignment Node answers the argv[0] it was started with, which is
// "node" for the `node main.ts` a compiled program behaves as (and a path ending in /node when node is started by path).
// v2 answered the compiled executable's own path.
const t = process.title;
console.log(t === "node" || t.endsWith("/node"));
process.title = "pi-test";
console.log(process.title);
