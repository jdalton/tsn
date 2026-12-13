export {};
import * as qs from "node:querystring";
import dc from "node:diagnostics_channel";
import { AsyncResource, AsyncLocalStorage } from "node:async_hooks";
import * as https from "node:https";
import * as http from "node:http";
import * as tls from "node:tls";
import * as tty from "node:tty";
import * as dns from "node:dns";
import * as dnsp from "node:dns/promises";
import * as wt from "node:worker_threads";
import * as vm from "node:vm";
import { startupSnapshot } from "node:v8";
import { log as clog } from "node:console";
import { constants as h2 } from "node:http2";
import { constants as sq } from "node:sqlite";
import kconst from "node:constants";

// querystring
const p = qs.parse("a=1&b=2&a=3&c=%E4%B8%AD&d+e=f+g&x");
console.log(p, Object.keys(p));
console.log(qs.stringify({ a: [1, 2], b: true, c: "x y", d: null }), qs.escape("a b&c"), qs.unescape("%41%zz"));
console.log((qs as any).unescapeBuffer("a%20b+c", true), qs.decode === qs.parse);

// diagnostics_channel
const ch = dc.channel("my-channel");
console.log(ch.hasSubscribers, dc.hasSubscribers("my-channel"), dc.channel("my-channel") === ch);
const sub = (m: unknown, name: string | symbol) => console.log("got", m, name);
dc.subscribe("my-channel", sub);
console.log(ch.hasSubscribers);
ch.publish({ x: 1 });
console.log(dc.unsubscribe("my-channel", sub), dc.unsubscribe("my-channel", sub), ch.hasSubscribers);
const tc = dc.tracingChannel("op");
(tc as any).subscribe({ start: (m: any) => console.log("start", m.n), end: (m: any) => console.log("end", m.result) });
console.log((tc as any).traceSync((a: number) => a * 2, { n: 7 } as any, undefined, 21));
try { dc.channel(42 as any); } catch (e: any) { console.log(e.code, e.message); }

// async_hooks
const r = new AsyncResource("MyRes");
console.log(r.runInAsyncScope(function (this: any, a: number, b: number) { return this.k + a + b; }, { k: 1 }, 2, 3));
const bound: any = AsyncResource.bind((x: number) => x + 1);
console.log(bound(41), new AsyncLocalStorage().getStore());
try { new AsyncResource(5 as any); } catch (e: any) { console.log(e.code); }

// https / tls / tty / worker_threads / vm / v8 / console / constants
const ga: any = https.globalAgent;
console.log(ga.defaultPort, ga.protocol, ga instanceof http.Agent, (new https.Agent() as any).maxCachedSessions);
console.log(tls.DEFAULT_MIN_VERSION, tls.DEFAULT_MAX_VERSION, tls.DEFAULT_ECDH_CURVE, typeof tls.connect);
console.log(tty.isatty(-1), tty.isatty(1.5), tty.isatty(99), typeof tty.WriteStream);
console.log(wt.isMainThread, wt.parentPort, wt.workerData, wt.threadId, String(wt.SHARE_ENV));
wt.setEnvironmentData("k", 1);
console.log(wt.getEnvironmentData("k"));
const o = {};
wt.markAsUntransferable(o);
console.log(wt.isMarkedAsUntransferable(o), wt.isMarkedAsUntransferable({}));
console.log(vm.isContext({}), String(vm.constants.DONT_CONTEXTIFY), startupSnapshot.isBuildingSnapshot());
clog("console module log");
console.log(h2.HTTP2_HEADER_STATUS, h2.NGHTTP2_CANCEL, (sq as any).SQLITE_OK);
const k: any = kconst;
console.log(k.O_RDONLY, k.ENOENT, k.SIGTERM, k.S_IFDIR);

// dns
dns.lookup("127.0.0.1", (err, addr, fam) => console.log("lookup ip", err, addr, fam));
dns.lookup("localhost", { all: true, family: 4 }, (err, addrs) => console.log("lookup localhost", err, addrs));
dns.lookup("no-such-host.invalid", (err: any) => console.log("lookup fail", (err as any).code, (err as any).syscall, (err as any).hostname));
dnsp.lookup("::1").then((r) => console.log("promises", r));
console.log(dns.getDefaultResultOrder(), dns.ADDRCONFIG, dns.NOTFOUND);
try { dns.lookup("x", { family: 5 } as any, () => {}); } catch (e: any) { console.log(e.code, e.message); }
