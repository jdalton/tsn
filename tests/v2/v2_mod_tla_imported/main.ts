// Entry module importing transitive TLA modules, sync-after-TLA module, and fff.node.ts-style rejected dynamic import().catch()
import { order, leafValue, liveCount, bumpLive } from "./leaf.ts";
import { midValue } from "./mid.ts";
import { syncDerived } from "./sync_mid.ts";
import { fffAvailable, fffFallback } from "./fff_like.ts";

order.push("main:start");
console.log("values:", leafValue, midValue, syncDerived);
console.log("live before:", liveCount);
console.log("bump:", bumpLive(7), "live after:", liveCount);
console.log("fff:", fffAvailable, fffFallback);
order.push("main:done");
console.log("order:", order.join(" -> "));
