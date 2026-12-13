// FAILS on v2: run: "code generation from strings (Function / new Function) not supported yet" (protobufjs/src/util/codegen.js:53, the generated encoders / decoders / verifiers).
// protobufjs: parse a .proto schema (nested messages, enums, maps, oneofs, repeated / packed fields, 64-bit integers), then
// create, verify, encode, decode and convert generated messages, also length-delimited and through JSON descriptors.
import protobufNs from "protobufjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const protobuf: any = (protobufNs as any).default ?? protobufNs;
const proto = `syntax = "proto3"; package bench;
enum Role { GUEST = 0; USER = 1; ADMIN = 2; }
message Address { string city = 1; string zip = 2; repeated double geo = 3; }
message Item { uint32 id = 1; string name = 2; sint64 delta = 3; fixed64 stamp = 4; float ratio = 5; bool ok = 6; bytes blob = 7; }
message User { uint64 id = 1; string name = 2; Role role = 3; Address address = 4; repeated Item items = 5; map<string, int32> scores = 6; repeated sint32 deltas = 7 [packed = true]; oneof contact { string email = 8; uint32 phone = 9; } optional string note = 10; repeated string tags = 11; }
message Batch { repeated User users = 1; int64 at = 2; }`;
const root = protobuf.parse(proto, { keepCase: true }).root, User = root.lookupType("bench.User"), Batch = root.lookupType("bench.Batch"), Role = root.lookupEnum("bench.Role");
const sum = (u: Uint8Array) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
function user(i: number): any { const u: any = { id: i * 1000003, name: word() + " " + word() + (i % 9 == 0 ? " é日本" : ""), role: rnd(3), address: { city: word(), zip: String(10000 + rnd(89999)), geo: [rnd(18000) / 100 - 90, rnd(36000) / 100 - 180] }, items: [], scores: {}, deltas: [], tags: [word(), word()].slice(rnd(3)) }; const n = rnd(6); for (let k = 0; k < n; k++) u.items.push({ id: rnd(1 << 30), name: word(), delta: -rnd(1 << 30) * 4096, stamp: rnd(1 << 30) * 1024, ratio: rnd(1000) / 8, ok: rnd(2) == 0, blob: new Uint8Array([k, rnd(256), 255]) }); for (let k = 0; k < 3; k++) { u.scores[word()] = rnd(2000) - 1000; u.deltas.push(rnd(4000) - 2000); } if (rnd(2)) u.email = word() + "@example.com"; else u.phone = rnd(1 << 30); if (rnd(3) == 0) u.note = word(); return u; }
let h = 203, bytes = 0, ok = 0, bad = 0;
const fromJson = protobuf.Root.fromJSON(root.toJSON()).lookupType("bench.User");
for (let i = 0; i < 20000; i++) {
  const u = user(i), err = User.verify(u); if (err) { bad++; continue; }
  const msg = User.create(u), buf: Uint8Array = User.encode(msg).finish(), back = User.decode(buf), obj = User.toObject(back, { longs: String, enums: String, bytes: String, defaults: i % 2 == 0, arrays: true, objects: true, oneofs: true });
  bytes += buf.length; if (obj.name === u.name && obj.items.length === u.items.length && obj.contact === (u.email ? "email" : "phone")) ok++;
  let s = sum(buf) + ":" + obj.id + ":" + obj.role + ":" + (obj.items[0] ? obj.items[0].delta + "," + obj.items[0].stamp + "," + obj.items[0].blob : "") + ":" + Object.keys(obj.scores).length;
  if (i % 10 == 0) { const d = User.encodeDelimited(User.fromObject({ ...obj, role: Role.values[obj.role] })).finish(), r = protobuf.Reader.create(d), again = User.decodeDelimited(r), j = JSON.stringify(again.toJSON()), viaJson = fromJson.decode(buf); s += ":" + d.length + ":" + j.length + ":" + viaJson.name.length + ":" + (User.verify({ ...u, id: "x" }) ?? "") + (User.verify({ ...u, role: 9 }) ?? ""); }
  if (i % 300 == 0) { const b = Batch.encode({ users: [u, user(i + 1)], at: 1700000000000 + i }).finish(), bb = Batch.decode(b); s += ":" + b.length + ":" + bb.users.length + ":" + String(bb.at); }
  h = hash(h, s);
}
console.log("bytes", bytes, "ok", ok, "bad", bad, "hash", h);
