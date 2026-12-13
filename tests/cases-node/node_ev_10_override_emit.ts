// A user subclass overrides emit and keeps the argument array: then emit's arguments cannot be placed on the call-site stack (calling by the base class's type also reaches it).
import { EventEmitter } from "events";

class Recorder extends EventEmitter {
  calls: unknown[][] = [];
  emit(event: string, ...args: unknown[]): boolean {
    this.calls.push(args);
    return super.emit(event, ...args);
  }
}

function send(em: EventEmitter, i: number): void {
  em.emit("v", i, "n" + i);
}

const r = new Recorder();
r.on("v", (i: number, s: string) => { console.log("got", i, s); });
for (let i = 0; i < 3; i++) send(r, i);
r.emit("v", 9, "direct");
console.log(JSON.stringify(r.calls));
