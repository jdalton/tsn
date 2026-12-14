// The Node stdlib corners Effect 4.1 / Drizzle / OpenCode meet on their way in:
// - node:sqlite's allowExtension option: accepted and remembered, not refused at once (@effect/sql-sqlite-node passes
//   { allowExtension: true } and then calls enableLoadExtension(false)); enableLoadExtension follows Node's checks, and
//   loadExtension itself is still not here.
// - node:stream/consumers: text / json / buffer / arrayBuffer / blob over an async iterable, a Readable and a web stream.
// - node:dgram loadable (a barrel import must not fail), and the feature tests Effect makes: crypto.getCiphers,
//   typeof crypto.argon2 / createECDH, typeof module.registerHooks.
import { DatabaseSync } from "node:sqlite";
import * as consumers from "node:stream/consumers";
import { Readable } from "node:stream";
import * as dgram from "node:dgram";
import * as crypto from "node:crypto";
import * as nodeModule from "node:module";

const sh = (n: string, f: () => unknown): void => {
  try {
    console.log(n, f());
  } catch (e: any) {
    console.log(n, "THROWS", e.name, e.code, e.message);
  }
};
const sha = async (n: string, f: () => Promise<unknown>): Promise<void> => {
  try {
    console.log(n, await f());
  } catch (e: any) {
    console.log(n, "REJECTS", e.name, e.code, e.message);
  }
};

// ---- node:sqlite: allowExtension deferred ----
const db = new DatabaseSync(":memory:", { allowExtension: true });
db.enableLoadExtension(false);
console.log("allowed at creation", db.isOpen);
db.exec("create table t(id integer primary key, name text, score real)");
const ins = db.prepare("insert into t(name, score) values (?, ?)");
console.log("insert", ins.run("effect", 1.5), ins.run("drizzle", 2.5));
console.log("all", db.prepare("select id, name, score from t order by id").all());
console.log("get", db.prepare("select name from t where id = ?").get(2));
let loadThrew = false;
try {
  db.loadExtension("/nonexistent/extension");
} catch {
  loadThrew = true;
}
console.log("loadExtension throws", loadThrew);
db.enableLoadExtension(true);   // (the option is what permits it, not the call before: still allowed)
db.enableLoadExtension(false);
db.close();
console.log("closed", db.isOpen);
sh("closed enableLoadExtension", () => (db as any).enableLoadExtension(false));

// a database made without the option: enable(false) is a no-op, enable(true) is refused, a bad argument is a TypeError
const plain = new DatabaseSync(":memory:");
sh("enable without the option", () => plain.enableLoadExtension(true));
sh("disable without the option", () => plain.enableLoadExtension(false));
sh("enable(number)", () => (plain as any).enableLoadExtension(1));
sh("enable()", () => (plain as any).enableLoadExtension());
plain.close();

// ---- node:stream/consumers ----
async function* mixed(): AsyncGenerator<unknown> {
  yield Buffer.from("he");
  yield "llo";
  yield new Uint8Array([0xe2, 0x82, 0xac]);   // "€": its bytes across two chunks
}
async function* jsonChunks(): AsyncGenerator<unknown> {
  yield Buffer.from('{"a":[1,2');
  yield Buffer.from("],\"b\":null}");
}
async function* failing(): AsyncGenerator<unknown> {
  yield Buffer.from("x");
  throw new Error("stream failed");
}
console.log("text", JSON.stringify(await consumers.text(mixed())));
console.log("json", JSON.stringify(await consumers.json(jsonChunks())));
const buf = await consumers.buffer(mixed());
console.log("buffer", Buffer.isBuffer(buf), buf.length, JSON.stringify(buf.toString()));
const ab = await consumers.arrayBuffer(mixed());
console.log("arrayBuffer", Object.prototype.toString.call(ab), ab.byteLength, JSON.stringify(Buffer.from(ab).toString()));
const bl = await consumers.blob(mixed());
console.log("blob", bl instanceof Blob, bl.size, JSON.stringify(bl.type), Object.prototype.toString.call(bl));
console.log("readable text", JSON.stringify(await consumers.text(Readable.from(["re", Buffer.from("ad")]))));
const web = new ReadableStream({
  start(c: any) {
    c.enqueue(new TextEncoder().encode("we"));
    c.enqueue("b");
    c.close();
  },
}) as any;
console.log("web stream text", JSON.stringify(await consumers.text(web)));
await sha("text of a failing stream", () => consumers.text(failing()));

// ---- node:dgram: loadable, and the factory is there ----
console.log("dgram", typeof dgram.createSocket, typeof dgram.Socket, typeof (dgram as any).default.createSocket);

// ---- crypto: getCiphers, argon2, createECDH as Effect tests for them ----
const ciphers = crypto.getCiphers();
let sorted = true;
for (let i = 1; i < ciphers.length; i++) if (ciphers[i - 1] > ciphers[i]) sorted = false;
console.log("getCiphers", Array.isArray(ciphers), sorted, ciphers.length > 0, ciphers.indexOf("aes-256-gcm") !== -1,
  ciphers.indexOf("aes-128-cbc") !== -1, ciphers.indexOf("chacha20-poly1305") !== -1, ciphers.indexOf("AES-256-GCM") === -1);
console.log("getCiphers anew", crypto.getCiphers() !== ciphers);
console.log("argon2", typeof (crypto as any).argon2, typeof (crypto as any).argon2Sync, typeof (crypto as any).createECDH);

// ---- node:module: registerHooks and the builtin list ----
console.log("module", typeof (nodeModule as any).registerHooks, (nodeModule as any).isBuiltin("stream/consumers"),
  (nodeModule as any).isBuiltin("node:stream/consumers"), (nodeModule as any).isBuiltin("node:dgram"));
