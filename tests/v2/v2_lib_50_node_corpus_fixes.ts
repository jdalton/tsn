export {};
// library differences found by the corpus (cases): globals on globalThis, Node's removeEventListener capture reading,
// [[Set]] on primitives, TextDecoder after a fatal error, parseInt in other radixes, the getter-only TypeError text

// fetch / Headers / crypto are properties of the global object
const g = globalThis as any;
console.log(typeof g.fetch, typeof g.Headers, typeof g.Response, globalThis.fetch === fetch);
console.log(typeof g.crypto, typeof g.crypto?.getRandomValues, typeof crypto.randomUUID, g.crypto === crypto);
console.log(crypto.getRandomValues(new Uint8Array(8)).length, crypto.randomUUID().length, Object.prototype.toString.call(crypto));
console.log(Object.keys(globalThis).includes("fetch"), Object.keys(globalThis).includes("Headers"));

// removeEventListener(type, fn, true): Node reads options?.capture, so `true` removes the non-capture listener
const t = new EventTarget();
const log: string[] = [];
const a = (e: Event) => log.push("a:" + e.type);
t.addEventListener("x", a);
t.addEventListener("x", a, true);
t.removeEventListener("x", a);
t.removeEventListener("x", a, true);
t.dispatchEvent(new Event("x"));
t.removeEventListener("x", a, { capture: true });
t.dispatchEvent(new Event("x"));
console.log(log.join(","));

// [[Set]] on a primitive (strict code)
for (const [v, k] of [["abc", "callbacks"], [5, "x"], [true, "y"], ["abc", "length"], ["abc", "1"], ["abc", "7"]] as [unknown, string][]) {
  try {
    (v as any)[k] = 1;
    console.log("no throw", k);
  } catch (e) {
    console.log((e as Error).constructor.name, (e as Error).message);
  }
}
let seen: unknown = null;
Object.defineProperty(String.prototype, "tag", { set(this: unknown, x: unknown) { seen = typeof this + ":" + String(x); }, configurable: true });
(("s" as any).tag = 9);
console.log(seen);

// TextDecoder: a fatal error ends the stream (the BOM is looked for again)
const d = new TextDecoder("utf-8", { fatal: true });
d.decode(new Uint8Array([0x43, 0xe4]), { stream: true });
try { d.decode(); } catch (e) { console.log((e as Error).name); }
console.log(JSON.stringify(d.decode(new Uint8Array([0xef, 0xbb, 0xbf, 0x44]))));

// parseInt in a radix other than 2^k / 10: V8's 32-bit parts folded in double
for (const r of [3, 7, 12, 36]) console.log(r, parseInt("999999999999999999999", r), parseInt("zzzzzzzzzzzzzzzzzz", r));

// a setter-less accessor names the receiver's class
class A { get d(): number { return 1; } }
class C extends A {}
for (const o of [new A(), new C(), Object.create(null), { get q() { return 1; } }]) {
  try { (o as any).d = 2; (o as any).q = 2; console.log("ok"); } catch (e) { console.log((e as Error).message); }
}

// structuredClone of ArrayBuffers and views: copies; views of one buffer share the cloned buffer
const ab = new ArrayBuffer(8);
const u8 = new Uint8Array(ab, 2, 4); u8.set([1, 2, 3, 4]);
const f64 = new Float64Array([1.5, -2]);
const dv = new DataView(ab, 1, 3);
const cl = structuredClone({ ab, u8, f64, dv, buf: Buffer.from("hi") });
console.log(cl.ab !== ab, cl.ab.byteLength, cl.u8 instanceof Uint8Array, cl.u8.byteOffset, Array.from(cl.u8).join(","), cl.u8.buffer === cl.ab);
console.log(cl.f64 instanceof Float64Array, cl.f64[0], cl.f64[1], cl.dv instanceof DataView, cl.dv.byteOffset, cl.dv.byteLength, cl.dv.buffer === cl.ab);
console.log(Object.prototype.toString.call(cl.buf), Buffer.isBuffer(cl.buf), Array.from(cl.buf).join(","));
u8[0] = 9;
console.log(cl.u8[0], new Uint8Array(cl.ab)[2]);

// a write to a static getter-only property of a class throws a TypeError (V8's text quotes the class source)
class StaticG { static get g(): string { return "gg"; } }
try { (StaticG as any).g = "x"; console.log("no throw"); } catch (e) { console.log("static getter-only:", e instanceof TypeError); }

// node:buffer re-exports the Blob / File globals
import bufferMod, { Blob as BufBlob, File as BufFile } from "node:buffer";
console.log((BufBlob as unknown) === Blob, (BufFile as unknown) === File, (bufferMod.Blob as unknown) === Blob, new BufBlob(["ab"]).size);
