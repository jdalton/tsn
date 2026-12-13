// dns-packet: encode and decode generated DNS messages (queries, A / AAAA / MX / TXT / SRV / CNAME records, compression pointers) and a streaming length-prefixed form.
import dns from "dns-packet";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const names = ["example.com", "mail.example.com", "a.b.c.example.org", "www.test.net", "x.y.z"];
function ip4(): string { return [rnd(256), rnd(256), rnd(256), rnd(256)].join("."); }
function ip6(): string { return Array.from({ length: 8 }, () => rnd(65536).toString(16)).join(":"); }
function rr(): any { const r = rnd(7), name = names[rnd(5)]; const base = { name, ttl: rnd(86400), class: "IN" }; switch (r) { case 0: return { ...base, type: "A", data: ip4() }; case 1: return { ...base, type: "AAAA", data: ip6() }; case 2: return { ...base, type: "MX", data: { preference: rnd(50), exchange: names[rnd(5)] } }; case 3: return { ...base, type: "TXT", data: ["v=spf1 include:x" + rnd(9), "k=" + rnd(1000)] }; case 4: return { ...base, type: "SRV", data: { priority: rnd(9), weight: rnd(99), port: rnd(65535), target: names[rnd(5)] } }; case 5: return { ...base, type: "CNAME", data: names[rnd(5)] }; default: return { ...base, type: "NS", data: names[rnd(5)] }; } }
let h = 1, acc = 0, ok = 0;
for (let i = 0; i < 30000; i++) {
  const pkt: any = { type: rnd(2) ? "query" : "response", id: rnd(65536), flags: rnd(2) ? dns.RECURSION_DESIRED : 0, questions: [{ type: "A", name: names[rnd(5)] }], answers: Array.from({ length: rnd(5) }, rr), authorities: Array.from({ length: rnd(2) }, rr), additionals: Array.from({ length: rnd(3) }, rr) };
  const buf = dns.encode(pkt); acc += buf.length;
  const dec = dns.decode(buf); h = hash(h, JSON.stringify(dec));
  if (dec.answers!.length == pkt.answers.length) ok++;
  const sb = dns.streamEncode(pkt); acc += dns.streamDecode(sb).answers!.length + dns.encodingLength(pkt);
}
console.log("acc", acc, "ok", ok, "hash", h);
