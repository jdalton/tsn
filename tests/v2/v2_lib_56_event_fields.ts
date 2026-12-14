// Event's state in its own private fields (lib/node/internal/event_target.ts), and its rest-parameter constructors
const t = new EventTarget();
const seen: string[] = [];
t.addEventListener("x", (e: any) => {
  seen.push([e.type, e.eventPhase, e.target === t, e.currentTarget === t, e.cancelable, e.defaultPrevented, e.composedPath().length].join("/"));
  e.preventDefault();
  e.stopImmediatePropagation();
  try { t.dispatchEvent(e); } catch (err: any) { seen.push(err.code); }
});
t.addEventListener("x", () => { seen.push("second (not run)"); });
const e1 = new Event("x", { cancelable: true });
const r1 = t.dispatchEvent(e1);
seen.push(String(r1), String(e1.defaultPrevented), String(e1.eventPhase), String(e1.currentTarget), String(e1.target === t), String(e1.cancelBubble));
const e2 = new CustomEvent("y", { detail: { n: 1 }, bubbles: true });
seen.push(e2.type, String(e2.bubbles), JSON.stringify(e2.detail), String(e2.returnValue), String(typeof e2.timeStamp), String(e2.isTrusted));
try { (Object.getOwnPropertyDescriptor(Event.prototype, "type")!.get as any).call({}); } catch (err: any) { seen.push(err.code); }
try { t.dispatchEvent({} as any); } catch (err: any) { seen.push(err.code); }
try { new (Event as any)(); } catch (err: any) { seen.push(err.code); }
try { new (CustomEvent as any)(); } catch (err: any) { seen.push(err.code); }
try { new Event("z", 5 as any); } catch (err: any) { seen.push(err.code); }
seen.push(Object.keys(e2).length + "", new Event(undefined as any).type, String(new Event(null as any).type));
let n = 0;
t.addEventListener("tick", (e: any) => { n += e.detail; });
for (let i = 0; i < 5000; i++) t.dispatchEvent(new CustomEvent("tick", { detail: i }));
console.log(seen.join(" | "));
console.log(n);
// Independent flags, cancellation, and redispatch on a different target.
for (let mask = 0; mask < 8; mask++) {
  const e = new Event("flags", { bubbles: !!(mask & 1), cancelable: !!(mask & 2), composed: !!(mask & 4) });
  const a = new EventTarget(), b = new EventTarget();
  a.addEventListener("flags", () => { e.preventDefault(); e.stopPropagation(); });
  b.addEventListener("flags", () => {
    console.log("during", e.target === b, e.currentTarget === b, e.eventPhase, e.composedPath()[0] === b);
  });
  console.log(mask, a.dispatchEvent(e), b.dispatchEvent(e), e.bubbles, e.cancelable, e.composed,
    e.returnValue, e.defaultPrevented, e.currentTarget, e.target === b, e.eventPhase, e.composedPath().length);
}
