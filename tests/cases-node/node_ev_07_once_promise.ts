// Testing events: the module-exported once(emitter, name) returns a Promise; resolves with the argument array when the event arrives, rejects if "error" comes first.
import { EventEmitter, once } from "node:events";

async function main(): Promise<void> {
  const e = new EventEmitter();
  setTimeout(() => e.emit("ready", "ok", 7), 5);
  const args = await once(e, "ready");
  console.log(args.length, String(args[0]), String(args[1]), e.listenerCount("ready"), e.listenerCount("error"));

  const f = new EventEmitter();
  setTimeout(() => f.emit("error", new Error("went wrong")), 5);
  try {
    await once(f, "never");
    console.log("unexpected");
  } catch (err) {
    console.log("rejected:", (err as Error).message);
  }
}
main().then(() => console.log("done"));
