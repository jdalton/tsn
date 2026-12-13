// interface slot takes the erased listener form; each call site wraps its typed listener for the overload the literal event picked.
import { EventEmitter } from "node:events";
interface Req { path: string }
interface Res { statusCode: number; headers: Record<string, string> }
interface SockLike {
  readyState: number;
  send(data: string): void;
  on(event: "open", listener: () => void): unknown;
  on(event: "message", listener: (data: string) => void): unknown;
  on(event: "close", listener: (code: number, reason: string) => void): unknown;
  on(event: "error", listener: (err: Error) => void): unknown;
  on(event: "unexpected-response", listener: (request: Req, response: Res) => void): unknown;
}
class Sock extends EventEmitter {
  readyState = 0;
  send(data: string): void { console.log("send", data); }
}
const s = new Sock();
const w: SockLike = s;
w.on("open", () => console.log("open", w.readyState));
w.on("message", (data) => console.log("message", data.toUpperCase()));
w.on("close", (code, reason) => console.log("close", code + 1, reason.length));
w.on("error", (err) => console.log("error", err.message));
w.on("unexpected-response", (req, res) => console.log("unexpected", req.path, res.statusCode, res.headers["x-r"]));
function onClose(code: number, reason: string): void { console.log("named close", code, reason); }
w.on("close", onClose);
s.emit("open");
s.emit("message", "hi");
s.emit("close", 1000, "bye");
s.emit("error", new Error("boom"));
s.emit("unexpected-response", { path: "/ws" }, { statusCode: 403, headers: { "x-r": "revoked" } });
w.send("x");
s.off("close", onClose);
s.emit("close", 1001, "again");

// a hand-written implementation with its own erased listener table, and an overload set with a catch-all (non-literal event names)
interface Bus {
  on(event: "tick", listener: (n: number) => void): this;
  on(event: "named", listener: (name: string, at: number) => void): this;
  on(event: string, listener: (...args: any[]) => void): this;
}
class MiniBus implements Bus {
  private ls = new Map<string, ((...args: any[]) => void)[]>();
  on(event: string, listener: (...args: any[]) => void): this {
    const l = this.ls.get(event) ?? [];
    l.push(listener);
    this.ls.set(event, l);
    return this;
  }
  fire(event: string, ...args: unknown[]): void { for (const l of this.ls.get(event) ?? []) l(...args); }
}
const mb = new MiniBus();
const bus: Bus = mb;
bus.on("tick", (n) => console.log("tick", n * 2)).on("named", (name, at) => console.log("named", name, at));
const dynamicEvent: string = ["ti", "ck"].join("");
bus.on(dynamicEvent, (...args) => console.log("any", args.length, args[0]));
mb.fire("tick", 21);
mb.fire("named", "x", 3);
