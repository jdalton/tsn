// blakejs + bech32 + varint + msgpack-lite + borc + engine.io-parser + sdp-transform: BLAKE2b / BLAKE2s digests,
// Bech32 / Bech32m addresses, varint encodings, MessagePack and CBOR round trips, engine.io packets and SDP
// session descriptions, over generated values.
import blakeNs from "blakejs";
import { bech32, bech32m } from "bech32";
import varintNs from "varint";
import msgpackNs from "msgpack-lite";
import borcNs from "borc";
import { encodePacket, decodePacket, encodePayload, decodePayload } from "engine.io-parser";
import * as sdpNs from "sdp-transform";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const blake: any = (blakeNs as any).blake2bHex ? blakeNs : (blakeNs as any).default, varint: any = (varintNs as any).encode ? varintNs : (varintNs as any).default, msgpack: any = (msgpackNs as any).encode ? msgpackNs : (msgpackNs as any).default, borc: any = (borcNs as any).encode ? borcNs : (borcNs as any).default, sdp: any = (sdpNs as any).parse ? sdpNs : (sdpNs as any).default;
const hex = (u: ArrayLike<number>) => { let s = ""; for (let i = 0; i < u.length; i++) s += (u[i] < 16 ? "0" : "") + u[i].toString(16); return s; };
const bytes = (n: number) => { const u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = rnd(256); return u; };
function val(d: number): any { const k = rnd(d > 2 ? 5 : 8); return k == 0 ? rnd(1e6) : k == 1 ? -rnd(70000) : k == 2 ? word() : k == 3 ? rnd(1000) / 8 : k == 4 ? rnd(2) == 0 : k == 5 ? Array.from({ length: rnd(5) }, () => val(d + 1)) : k == 6 ? { [word()]: val(d + 1), [word() + "2"]: val(d + 1) } : null; }
function sdpText(i: number): string { return "v=0\r\no=- " + (1e9 + i) + " 2 IN IP4 127.0.0.1\r\ns=" + word() + "\r\nt=0 0\r\na=group:BUNDLE 0 1\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111 0\r\nc=IN IP4 0.0.0.0\r\na=rtcp:9 IN IP4 0.0.0.0\r\na=ice-ufrag:" + word() + "\r\na=ice-pwd:" + word() + word() + word() + "\r\na=fingerprint:sha-256 " + Array.from({ length: 8 }, () => (16 + rnd(239)).toString(16).toUpperCase()).join(":") + "\r\na=setup:actpass\r\na=mid:0\r\na=sendrecv\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\na=rtpmap:0 PCMU/8000\r\na=ssrc:" + rnd(1e9) + " cname:" + word() + "\r\na=candidate:1 1 udp 2113937151 192.168.1." + rnd(255) + " " + (1024 + rnd(60000)) + " typ host generation 0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\nc=IN IP4 0.0.0.0\r\na=mid:1\r\na=rtpmap:96 VP8/90000\r\na=rtcp-fb:96 nack pli\r\na=extmap:" + (1 + i % 9) + " urn:ietf:params:rtp-hdrext:toffset\r\na=simulcast:send 1;2\r\n"; }
let h = 258, acc = 0; const pending: Promise<void>[] = [];
for (let i = 0; i < 1500; i++) {
  const m = word() + " " + word() + i, b = bytes(20 + rnd(60)); let s = blake.blake2bHex(m) + blake.blake2sHex(m, undefined, 16) + hex(blake.blake2b(b, bytes(16), 24)); const ctx = blake.blake2bInit(32); blake.blake2bUpdate(ctx, b.subarray(0, 7)); blake.blake2bUpdate(ctx, b.subarray(7)); s += hex(blake.blake2bFinal(ctx)).slice(0, 16);
  const words5 = bech32.toWords(b.subarray(0, 20)), addr = bech32.encode(i % 2 ? "bc" : "tb", [0, ...words5], 200), am = bech32m.encode("bcrt", [1, ...words5]), dec = bech32.decode(addr, 200), bad = bech32.decodeUnsafe(addr.slice(0, -1) + (addr.endsWith("q") ? "p" : "q")); s += "|" + addr + am + dec.prefix + hex(bech32.fromWords(dec.words.slice(1))).slice(0, 10) + (bad === undefined);
  const vn = rnd(2 ** 31) * (i % 3 == 0 ? 2 ** 20 : 1), ve = varint.encode(vn); s += "|" + hex(ve) + (varint.decode(ve) === vn) + varint.encodingLength(vn);
  const v = { id: i, val: val(0), list: [val(1), val(1)], bin: Buffer.from(b.subarray(0, 9)) }, mp = msgpack.encode(v), mb = msgpack.decode(mp), cb = borc.encode(v), cbk = borc.decodeFirst(cb); s += "|" + mp.length + ":" + hex(mp).slice(0, 40) + ":" + (JSON.stringify(mb.val) === JSON.stringify(v.val)) + ":" + cb.length + ":" + hex(cb).slice(0, 40) + ":" + (JSON.stringify(cbk.list) === JSON.stringify(v.list)) + ":" + borc.encode(new Map<any, any>([[1, word()], [word(), [1.5, -7, 2 ** 40]]])).length;
  if (i % 3 == 0) { const sd = sdp.parse(sdpText(i)), w = sdp.write(sd); s += "|" + sd.media.length + ":" + sd.media[0].rtp.map((x: any) => x.codec).join(",") + ":" + sd.media[0].candidates[0].port + ":" + JSON.stringify(sdp.parseParams(sd.media[0].fmtp[0].config)) + ":" + JSON.stringify(sdp.parseSimulcastStreamList("1,~2;3")) + ":" + w.length + ":" + sd.fingerprint + (sd.media[0].fingerprint ? sd.media[0].fingerprint.hash.length : 0) + ":" + sdp.parsePayloads(sd.media[0].payloads).join("/"); }
  const k = i; pending.push(new Promise<void>(res => { encodePayload([{ type: "open", data: JSON.stringify({ sid: m }) }, { type: "message", data: m }, { type: "ping" }, { type: "message", data: b.buffer.slice(0, 8) as any }], (enc: string) => { const d = decodePayload(enc, "arraybuffer"); encodePacket({ type: "message", data: word() }, true, (one: any) => { h = hash(h, k + ":" + enc.length + ":" + d.length + ":" + d.map((p: any) => p.type[0]).join("") + ":" + one + ":" + decodePacket("4" + m).data + decodePacket("x").type); res(); }); }); }));
  acc += s.length; h = hash(h, s);
}
await Promise.all(pending);
console.log("acc", acc, "hash", h);
