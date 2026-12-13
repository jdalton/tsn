// A server in steady state: bursts of
// requests separated by waits long enough for the idle collection (tsn2_gc_idle.h). Each request parses and builds JSON,
// reads into 64 KiB buffers, and keeps a bounded set alive (sessions with message histories, an LRU of results of every
// size from 16 bytes to 200 KB). The live set stops growing after the first rounds, so memory should too, and the major
// collections should not follow the clock. stdout: a checksum (compared with Node); stderr with SOAK_TRACE=1: per 10 rounds
// the round, RSS and the anonymous memory in MB.
import * as fs from "node:fs";
import * as net from "node:net";
let seed = 4242;
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
const size = () => Math.floor(Math.exp(Math.log(16) + (rnd(10000) / 10000) * (Math.log(200000) - Math.log(16))));
const ROUNDS = Number(process.env.SOAK_ROUNDS || 240), PER = Number(process.env.SOAK_PER || 400), WAIT = Number(process.env.SOAK_WAIT || 300);
const trace = process.env.SOAK_TRACE === "1";
type Msg = { id: number; role: string; text: string; parts: { kind: string; data: string }[] };
const sessions = new Map<number, Msg[]>();
const lru = new Map<string, string | Uint8Array>();
let sum = 0, id = 0;
function request(r: number) {
  const sid = rnd(64);
  let h = sessions.get(sid);
  if (!h) { h = []; sessions.set(sid, h); }
  const body = JSON.stringify({ id: ++id, role: rnd(2) ? "user" : "assistant", text: "message " + id + " " + "z".repeat(rnd(400)), parts: [{ kind: "text", data: "p" + r }, { kind: "tool", data: "t".repeat(rnd(100)) }] });
  const m = JSON.parse(body) as Msg;
  h.push(m);
  if (h.length > 60) h.splice(0, h.length - 60);
  const s = size();
  const v = s > 8192 ? new Uint8Array(s).fill(id & 255) : "v".repeat(s) + id;
  lru.set("k" + rnd(1500), v);
  if (lru.size > 1000) lru.delete(lru.keys().next().value!);
  if (rnd(8) === 0) { const buf = new Uint8Array(65536); buf[rnd(65536)] = 7; let t = 0; for (let i = 0; i < 65536; i += 4096) t += buf[i]; sum = (sum + t) % 1000003; }
  const reply = JSON.stringify(h.slice(-5)).length;
  sum = (sum + reply + m.text.length) % 1000003;
}
function anon(): string {
  try {
    const st = fs.readFileSync("/proc/self/status", "utf8");
    const g = (k: string) => { const m = new RegExp(k + ":\\s+(\\d+)").exec(st); return m ? (Number(m[1]) / 1024).toFixed(1) : "?"; };
    return "rss " + g("VmRSS") + " anon " + g("RssAnon");
  } catch { return ""; }
}
async function main() {
  // a listening socket, as a server has: the loop waits in epoll, where the idle collection runs (tsn2_loop.h)
  const server = net.createServer(() => {});
  await new Promise<void>((res) => server.listen(0, "127.0.0.1", () => res()));
  for (let r = 0; r < ROUNDS; r++) {
    for (let i = 0; i < PER; i++) request(r);
    if (trace && r % 10 === 9) process.stderr.write("round " + (r + 1) + " " + anon() + "\n");
    await new Promise((res) => setTimeout(res, WAIT));
  }
  let live = 0;
  for (const h of sessions.values()) live += h.length;
  console.log("checksum", sum, "messages", live, "lru", lru.size);
  server.close();
}
main();
