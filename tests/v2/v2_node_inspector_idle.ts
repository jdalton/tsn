import inspector, { Session, close, url, waitForDebugger } from "node:inspector";
import { EventEmitter } from "node:events";

const session = new Session();
console.log(typeof inspector.open, inspector.Session === Session, session instanceof EventEmitter);
console.log(url(), inspector.url(), close(), url());
console.log(session.disconnect(), session.disconnect());

let called = false;
function check(f: () => void): void {
  try {
    f();
    console.log("did not throw");
  } catch (e: any) {
    console.log(e.name, e.code);
  }
}
check(() => session.post("Profiler.enable"));
check(() => session.post("Profiler.enable", () => { called = true; }));
check(() => session.post("Profiler.enable", {}, () => { called = true; }));
check(() => session.post(4 as any));
check(() => session.post("Profiler.enable", [] as any));
check(() => (session as any).post("Profiler.enable", {}, 123));
check(() => session.connectToMainThread());
check(() => waitForDebugger());
console.log(called);
