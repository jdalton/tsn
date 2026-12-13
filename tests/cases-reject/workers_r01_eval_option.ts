// expect-error: error[TSN2030]: this use of new Worker is not supported yet (the argument count or form, or the required return type, has no matching implementation in lib/classes yet)
// tsn-types: node
// new Worker(source, { eval: true }) runs JavaScript source text: a native program has no JavaScript engine, so the option is not accepted.
import { Worker } from "node:worker_threads";
const w = new Worker("require('node:worker_threads').parentPort.postMessage(1)", { eval: true });
w.on("message", (m: unknown) => console.log(m));
