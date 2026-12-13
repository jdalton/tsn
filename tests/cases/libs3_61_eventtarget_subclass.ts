// Subclassing EventTarget and giving addEventListener a concrete signature via an interface (p-queue); the signal option, once, capture, preventDefault
type EventMap = { idle: Event; completed: CustomEvent<unknown> };
type EventName = keyof EventMap;
class Q extends EventTarget {
  emit(name: EventName, detail?: unknown) { this.dispatchEvent(new CustomEvent(name, { detail })); }
  wait(events: EventName[]): Promise<void> {
    return new Promise((resolve) => {
      const controller = new AbortController();
      const listener = () => { controller.abort(); resolve(); };
      for (const event of events) this.addEventListener(event, listener, { signal: controller.signal });
    });
  }
}
interface Q {
  addEventListener<N extends EventName>(type: N, listener: (event: EventMap[N]) => void, options?: boolean | AddEventListenerOptions): void;
}
async function main() {
  const q = new Q();
  q.addEventListener("completed", (e) => console.log("completed", String(e.detail)));
  const w = q.wait(["idle", "completed"]);
  q.emit("completed", 5);
  await w;
  q.emit("idle");
  q.emit("completed", 6);
  console.log("done");
}
main();
function more() {
  const t = new EventTarget();
  const log: string[] = [];
  const a = (e: Event) => log.push("a:" + e.type);
  const b = (e: Event) => { log.push("b"); e.preventDefault(); };
  t.addEventListener("x", a);
  t.addEventListener("x", a); // The same one is not duplicated
  t.addEventListener("x", b, { once: true });
  t.addEventListener("x", a, true); // Different capture: counts as another
  const ev = new Event("x", { cancelable: true });
  log.push(String(t.dispatchEvent(ev)), String(ev.defaultPrevented));
  log.push(String(t.dispatchEvent(new Event("x", { cancelable: true }))));
  t.removeEventListener("x", a);
  t.removeEventListener("x", a, true);
  log.push(String(t.dispatchEvent(new Event("x"))));
  const ce = new CustomEvent("c");
  log.push(String(ce.detail));
  console.log(log.join(","));
}
more();
