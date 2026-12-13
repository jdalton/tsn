import { channel, hasSubscribers, subscribe, unsubscribe } from "node:diagnostics_channel";
import * as dc from "node:diagnostics_channel";

type Req = { origin: string; path: string };

function requestFromMessage(message: unknown): Req | undefined {
  if (!message || typeof message !== "object") return undefined;
  const r = (message as { request?: unknown }).request;
  if (!r || typeof r !== "object") return undefined;
  return r as Req;
}

const seen: string[] = [];
const ch = channel("undici:request:create");
console.log(ch.name, ch.hasSubscribers, hasSubscribers("undici:request:create"), hasSubscribers("nope"));
ch.subscribe((message) => {
  const req = requestFromMessage(message);
  seen.push(req ? `create ${req.origin}${req.path}` : "create ?");
});
console.log(ch.hasSubscribers, channel("undici:request:create") === ch);

const second = (message: unknown, name: string | symbol) => {
  seen.push(`second ${String(name)} ${typeof message}`);
};
ch.subscribe(second);
ch.publish({ request: { origin: "https://api.example", path: "/v1/x" } });
ch.publish(42);
// Channel#unsubscribe is declared void in @types/node (Node returns a boolean): only the module function is printed
ch.unsubscribe(second);
console.log(unsubscribe("undici:request:create", second));
ch.publish({ request: { origin: "o", path: "/p" } });

const onOther = (m: unknown) => seen.push(`other ${JSON.stringify(m)}`);
subscribe("other", onOther);
dc.channel("other").publish({ a: 1 });
console.log(unsubscribe("other", onOther), dc.hasSubscribers("other"));
dc.channel("other").publish({ a: 2 });

// unsubscribing during a publish does not change that publish
const c2 = dc.channel("c2");
const a = (m: unknown) => {
  seen.push("a");
  c2.unsubscribe(b);
};
const b = (m: unknown) => seen.push("b");
c2.subscribe(a);
c2.subscribe(b);
c2.publish(null);
c2.publish(null);
for (const s of seen) console.log(s);
