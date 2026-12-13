// hjson + @msgpack/msgpack: write generated configuration objects as Hjson (comments kept on round-trips, quoteless and
// multi-line strings), parse them back, and encode / decode the same objects as MessagePack (maps, binary, extension types).
import HjsonNs from "hjson";
import { encode, decode, ExtensionCodec, Encoder, Decoder, decodeMulti } from "@msgpack/msgpack";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Hjson: any = (HjsonNs as any).default ?? HjsonNs;
function val(d: number): any { switch (rnd(d > 2 ? 6 : 9)) { case 0: return rnd(100000) / 100; case 1: return word() + " " + word(); case 2: return rnd(2) == 0; case 3: return null; case 4: return -rnd(1 << 30); case 5: return rnd(4) == 0 ? "line one\nline two " + word() + "\n  indented" : rnd(3) == 0 ? "has # hash, comma: and {brace}" : word(); case 6: { const a = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; } default: { const o: any = {}; const n = 1 + rnd(6); for (let i = 0; i < n; i++) o[rnd(6) == 0 ? word() + " " + i : word() + i] = val(d + 1); return o; } } }
const ext = new ExtensionCodec(); ext.register({ type: 1, encode: (o: unknown) => (o instanceof Set ? encode([...o]) : null), decode: (d: Uint8Array) => new Set(decode(d) as any[]) });
const enc = new Encoder({ extensionCodec: ext, sortKeys: true, ignoreUndefined: true }), dec = new Decoder({ extensionCodec: ext });
const sum = (u: Uint8Array) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 186, bytes = 0, ok = 0;
for (let i = 0; i < 4500; i++) {
  const o: any = { name: word(), port: 1000 + rnd(9000), nested: val(0), list: [val(1), val(1)], when: i };
  const text = Hjson.stringify(o, { quotes: ["min", "keys", "strings", "all"][i % 4], separator: i % 3 == 0, bracesSameLine: i % 2 == 0, space: 2 + i % 3, multiline: i % 5 == 0 ? "no-tabs" : "std" }), back = Hjson.parse(text); if (JSON.stringify(back) === JSON.stringify(o)) ok++;
  const src = "{\n  # the " + word() + "\n  name: " + word() + " // trailing\n  /* block */ port: " + rnd(9999) + "\n  list: [ 1, 2 # two\n 3 ]\n  text:\n    '''\n    " + word() + "\n      more\n    '''\n  'quoted key': \"v\\n\"\n}", rt = Hjson.rt.parse(src); rt.port++; rt.added = word(); const kept = Hjson.rt.stringify(rt);
  const m = enc.encode({ ...o, tags: new Set([word(), word()]), bin: new Uint8Array([i & 255, 2, 3]), big: i % 7 == 0 ? 2 ** 40 + i : -i, u: undefined }), md: any = dec.decode(m); if (JSON.stringify(md.nested) === JSON.stringify(o.nested) && md.tags instanceof Set) ok++;
  const multi = new Uint8Array([...encode(i), ...encode(word()), ...encode([1, { a: null }])]); let cnt = 0; for (const x of decodeMulti(multi)) cnt += x == null ? 0 : 1;
  bytes += text.length + kept.length + m.length; h = hash(hash(h, text), kept + sum(m) + ":" + cnt + ":" + md.big + ":" + md.bin.length);
}
console.log("bytes", bytes, "ok", ok, "hash", h);
