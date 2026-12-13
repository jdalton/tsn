// node:timers (v2 built-in module): the global timer functions under their module names; `promises` is timers/promises.ts.
import * as promisesNs from "./timers/promises.ts";

const setTimeout_ = setTimeout;
const clearTimeout_ = clearTimeout;
const setInterval_ = setInterval;
const clearInterval_ = clearInterval;
const setImmediate_ = setImmediate;
const clearImmediate_ = clearImmediate;
const queueMicrotask_ = queueMicrotask;
export {
  setTimeout_ as setTimeout, clearTimeout_ as clearTimeout, setInterval_ as setInterval, clearInterval_ as clearInterval,
  setImmediate_ as setImmediate, clearImmediate_ as clearImmediate, queueMicrotask_ as queueMicrotask,
};
export const promises = promisesNs;

export default {
  setTimeout: setTimeout_, clearTimeout: clearTimeout_, setInterval: setInterval_, clearInterval: clearInterval_,
  setImmediate: setImmediate_, clearImmediate: clearImmediate_, queueMicrotask: queueMicrotask_, promises: promisesNs,
};
