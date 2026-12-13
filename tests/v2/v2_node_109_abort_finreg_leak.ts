export {};
import * as fs from "node:fs";
// Regression test for leak161:
// 1. FinalizationRegistry must hold unregister tokens weakly and perform unregister() in O(1).
// 2. AbortSignal.any() must not leak strong listeners on long-lived source signals, must flatten/keep
//    transitive dependent signals alive while they have active "abort" listeners, and must prune dead WeakRefs.
// 3. EventTarget.addEventListener(..., { signal }) must clean up its abort listener on removeEventListener / { once: true }.
function peakKb(): number {
  const m = /VmHWM:\s+(\d+)/.exec(fs.readFileSync("/proc/self/status", "utf8"));
  return m ? Number(m[1]) : -1;
}
const stress = (process.env.TSN2_GC_STRESS ?? "") !== "";
const inNode = process.versions.v8 !== undefined;
const N_FIN = stress ? 200 : 20_000;
const N_SIG = stress ? 200 : 4_000;

// ---- 1. FinalizationRegistry semantics + O(1) unregister + weak tokens ----
const reg = new FinalizationRegistry(() => {});
const t1 = {};
const tok1 = {};
reg.register(t1, "held1", tok1);
console.log("finreg obj unreg1", reg.unregister(tok1));
console.log("finreg obj unreg2", reg.unregister(tok1));

const t2 = {};
const symTok: any = Symbol("tok");
reg.register(t2, "held2", symTok);
console.log("finreg sym unreg1", reg.unregister(symTok));
console.log("finreg sym unreg2", reg.unregister(symTok));

let sameErr = false;
try { reg.register(t1, t1); } catch (e) { sameErr = e instanceof TypeError; }
let regSymErr = false;
try { reg.register(t1, "h", Symbol.for("global-sym-tok") as any); } catch (e) { regSymErr = e instanceof TypeError; }
console.log("finreg errors", sameErr, regSymErr);

const tFin = Date.now();
let unregOk = 0;
for (let i = 0; i < N_FIN; i++) {
  const target = { i };
  const token = { i, payload: new Uint8Array(4096) };
  reg.register(target, i, token);
  if ((i & 1) === 0) {
    if (reg.unregister(token)) unregOk++;
  }
  // odd i: never unregistered — token + 4 KiB payload must be reclaimable by GC
}
const finMs = Date.now() - tFin;
console.log("finreg loop", unregOk === Math.ceil(N_FIN / 2));

// ---- 2. AbortSignal.any semantics (direct, already-aborted, transitive active-listener survival) ----
{
  const ac1 = new AbortController();
  const ac2 = new AbortController();
  const s = AbortSignal.any([ac1.signal, ac2.signal]);
  let reason: any = null;
  s.addEventListener("abort", () => { reason = s.reason; });
  ac2.abort("boom");
  console.log("any basic", s.aborted, reason);
}
{
  const ac = new AbortController();
  ac.abort("already");
  const s = AbortSignal.any([ac.signal, new AbortController().signal]);
  console.log("any pre-aborted", s.aborted, s.reason);
}
{
  // Transitive AbortSignal.any: drop references to both intermediate and leaf signals while leaf has an active abort listener.
  const root = new AbortController();
  let firedReason: any = null;
  (() => {
    const mid = AbortSignal.any([root.signal, new AbortController().signal]);
    const leaf = AbortSignal.any([mid, new AbortController().signal]);
    leaf.addEventListener("abort", () => { firedReason = leaf.reason; });
  })();
  // Allocate enough garbage to trigger GC before aborting root
  for (let i = 0; i < (stress ? 20 : 4000); i++) {
    const junk = new Uint8Array(8192);
    junk[0] = i & 255;
  }
  root.abort("transitive-ok");
  console.log("any transitive", firedReason);
}

// ---- 3. Long-lived source signal: AbortSignal.any + addEventListener({ signal }) must not leak or go O(N^2) ----
const longAc = new AbortController();
const et = new EventTarget();
const tSig = Date.now();
let dispatched = 0;
for (let i = 0; i < N_SIG; i++) {
  const shortAc = new AbortController();
  const combined = AbortSignal.any([longAc.signal, shortAc.signal]);
  const payload = new Uint8Array(16384);
  payload[0] = i & 255;
  const onAbort = () => { dispatched += payload[0]; };
  combined.addEventListener("abort", onAbort);
  combined.removeEventListener("abort", onAbort);

  const onEv = () => { dispatched++; };
  et.addEventListener("ping", onEv, { signal: longAc.signal });
  et.removeEventListener("ping", onEv);

  et.addEventListener("once-ev", onEv, { once: true, signal: longAc.signal });
  et.dispatchEvent(new Event("once-ev"));
}
const sigMs = Date.now() - tSig;
let finalFired = 0;
const survivor = AbortSignal.any([longAc.signal]);
survivor.addEventListener("abort", () => { finalFired++; });
longAc.abort("done");
console.log("signal loop", dispatched === N_SIG, finalFired === 1, survivor.reason);

const kb = peakKb();
console.log(inNode || (kb > 0 && kb < 180 * 1024) ? "peak rss ok" : "peak rss too high: " + kb + " KiB");
console.log(inNode || stress || (finMs < 5000 && sigMs < 5000) ? "time ok" : `slow: fin=${finMs}ms sig=${sigMs}ms`);
