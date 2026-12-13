export {};
// a global of Node's (v2 implements them in its own modules) that the program replaces: the bare name reads the new value
const before = { fetch, Headers, URL };
const G = globalThis as any;
console.log(fetch === G.fetch, Headers === G.Headers, new Headers({ a: "1" }).get("a"));
G.fetch = (u: string) => "replaced " + u;
console.log(fetch === globalThis.fetch, fetch === before.fetch, (fetch as any)("x"), typeof fetch);
class H2 { get(k: string) { return "H2 " + k; } }
globalThis.Headers = H2 as any;
console.log(new Headers().get("a"), new Headers() instanceof H2, Headers === before.Headers, new Response("", { headers: { q: "1" } }).headers.get("q"));
(globalThis as any)["structuredClone"] = (x: unknown) => ["cloned", x];
console.log(structuredClone(1));
Object.defineProperty(globalThis, "Event", { value: class Ev2 { type = "ev2"; }, writable: true, configurable: true });
console.log(new Event("a").type, new AbortController().signal.aborted);
// a getter of the global object runs for the bare name too
let reads = 0;
Object.defineProperty(globalThis, "counted", { get() { return ++reads; }, configurable: true });
declare const counted: number;
console.log(counted, counted, counted + counted, reads);
// saved, replaced, put back
const root: any = typeof globalThis !== "undefined" ? globalThis : {};
const saved = root.URL;
root.URL = function (this: any, s: string) { this.href = "fake:" + s; };
console.log(new URL("http://a/b").href, typeof URL);
root.URL = saved;
console.log(new URL("http://a/b").href, URL === before.URL);
delete G.atob;
console.log(typeof atob, "atob" in globalThis);
try { atob("YQ=="); } catch (e) { console.log(String(e)); }
// @ts-ignore (a function declaration for the checker)
btoa = ((s: string) => "b:" + s) as any;
console.log(btoa("x"), globalThis.btoa("y"));
({ TextEncoder: globalThis.TextEncoder } = { TextEncoder: class T2 { encode() { return "t2"; } } as any });
console.log(new TextEncoder().encode("x"), new TextDecoder().decode(new Uint8Array([65])));
// these are not replaced: an object's own property of the same name is another thing
const o: any = { Buffer: 1, process: 2 };
o.Buffer = 3;
o.process = 4;
console.log(o.Buffer, Buffer.from("a").toString("hex"), typeof process.pid);
console.log(JSON.stringify(Object.getOwnPropertyDescriptor(globalThis, "Response"), (k, v) => (typeof v === "function" ? "f" : v)));
console.log(JSON.stringify(Object.getOwnPropertyDescriptor(globalThis, "TextDecoder"), (k, v) => (typeof v === "function" ? "f" : v)));
G.process = { env: process.env, fake: true };
console.log((process as any).fake, G.process === process, typeof process.env);
const buf = Buffer;
G.Buffer = { from: () => "fake" };
console.log(Buffer.from("x"), buf.from("x").length);
