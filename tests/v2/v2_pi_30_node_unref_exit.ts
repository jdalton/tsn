export {};
// the last work is done in a timer's callback: an unref'd timer that is due later does not keep the process
const t0 = Date.now();
setTimeout(() => console.log("not reached"), 3000).unref();
const iv = setInterval(() => console.log("not reached"), 2000);
iv.unref();
process.on("exit", () => console.log("exit", Date.now() - t0 < 1500));
await new Promise((r) => setTimeout(r, 5));
console.log("work");
setTimeout(() => setImmediate(() => console.log("immediate")), 5);
