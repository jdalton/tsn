// Testing events: event bus (pi's event-bus style) -- new EventEmitter, on/off/emit/removeAllListeners, async handlers.
import { EventEmitter } from "node:events";

interface EventBus {
  emit(channel: string, data: unknown): void;
  on(channel: string, handler: (data: unknown) => void): () => void;
}
interface EventBusController extends EventBus {
  clear(): void;
}

function createEventBus(): EventBusController {
  const emitter = new EventEmitter();
  return {
    emit: (channel, data) => {
      emitter.emit(channel, data);
    },
    on: (channel, handler) => {
      const safeHandler = async (data: unknown) => {
        try {
          await handler(data);
        } catch (err) {
          console.log(`Event handler error (${channel}):`, String(err));
        }
      };
      emitter.on(channel, safeHandler);
      return () => emitter.off(channel, safeHandler);
    },
    clear: () => {
      emitter.removeAllListeners();
    },
  };
}

const bus = createEventBus();
const seen: string[] = [];
const offA = bus.on("msg", (d) => {
  seen.push("A:" + String(d));
});
const offB = bus.on("msg", (d) => {
  if (d === "bad") throw new Error("handler B failed");
  seen.push("B:" + String(d));
});
bus.on("num", (d) => {
  if (typeof d === "number") seen.push("N:" + (d + 1));
});
bus.emit("msg", "one");
bus.emit("num", 41);
bus.emit("msg", "bad");
offA();
bus.emit("msg", "two");
offB();
bus.emit("msg", "three");
bus.emit("nobody", 1);
console.log(seen.join(" "));
bus.clear();
bus.emit("num", 1);
setTimeout(() => console.log("after:", seen.join(" ")), 5);
