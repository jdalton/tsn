// expect-error: MessageChannel
// tsn-types: node
// MessageChannel (ports transferred between workers) is not supported.
import { MessageChannel } from "node:worker_threads";
const { port1, port2 } = new MessageChannel();
port2.on("message", (m: unknown) => console.log(m));
port1.postMessage("x");
