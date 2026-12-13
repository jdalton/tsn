// events.setMaxListeners(n, ...targets): an EventTarget target (p-queue's PQueue is one) is accepted, like Node's
import { setMaxListeners, getMaxListeners, EventEmitter } from "node:events";

class Target extends EventTarget {}
const t = new Target();
console.log("EventTarget", setMaxListeners(Infinity, t));
console.log("many", setMaxListeners(5, t, t));

const ee = new EventEmitter();
setMaxListeners(7, ee);
console.log("emitter", ee.getMaxListeners(), getMaxListeners(ee));

const both = new EventTarget();
setMaxListeners(3, ee, both);
console.log("both", ee.getMaxListeners());

try { setMaxListeners(1, {} as EventTarget); console.log("plain object ok"); } catch (e) { console.log("plain object:", (e as Error).name, (e as Error).message); }
try { setMaxListeners(-1, t); console.log("negative ok"); } catch (e) { console.log("negative:", (e as Error).name, (e as Error).message); }
console.log("default", getMaxListeners(new EventEmitter()));
