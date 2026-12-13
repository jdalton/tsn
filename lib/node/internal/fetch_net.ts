// fetch's transport over v1's Rust HTTP client (net/, libtsn_net.a; natives in rt/tsn2_fetchnet.h). Loaded only by
// programs whose text names fetch (src/nodelib.rs ON_DEMAND); it installs itself with setTransport. Calling a
// __tsn2_net_ native puts net in the program's link set (src/lir_opt.rs link_set).
//
// Events: the client thread queues them and signals an eventfd; the loop's fd watcher (ref'd only while some request
// waits for an event, so a pending fetch keeps the process alive and an unread body does not) drains the queue on the
// main thread. A response body is a byte stream fed on demand (pull): chunks that arrive before a read wait in the
// request's queue, and the client stops reading the socket past 8 MB not yet handed out (flow control).
// The pull has undici's shape, because the microtask at which a read resolves is observable (a stream producer racing
// its consumer, e.g. an SDK parsing SSE while the program consumes events): undici's pull is an async function that
// awaits the next chunk of a Node Readable's async iterator (an async generator: `yield chunk`), enqueues it, and loops
// while the stream wants more; Readable.read() hands out everything buffered as one chunk. So a read of bytes already
// received resolves two microtasks later than a synchronous enqueue would (tests/v2/v2_pi_19_node_fetch_ticks.ts).
import { Uint8Array } from "./bytes.ts";
import { setTransport, fetchError, NetResponse } from "./fetch.ts";
import { createReadableStream, controllerEnqueue, controllerClose, controllerError, controllerDesiredSize } from "./webstreams.ts";
import { AbortSignal } from "./event_target.ts";
declare function __tsn2_net_fd(): number;
declare function __tsn2_net_start(method: string, url: string, headers: string, body: Uint8Array | null, redirect: number): number;
declare function __tsn2_net_drain(): void;
declare function __tsn2_net_poll(): number;
declare function __tsn2_net_ev_id(): number;
declare function __tsn2_net_ev_status(): number;
declare function __tsn2_net_ev_redirected(): boolean;
declare function __tsn2_net_ev_len(): number;
declare function __tsn2_net_ev_text(): string;
declare function __tsn2_net_ev_copy(u8: Uint8Array): void;
declare function __tsn2_net_consumed(id: number, n: number): void;
declare function __tsn2_net_cancel(id: number): void;
declare function __tsn2_io_watch(fd: number, events: number, cb: (events: number) => void): number;
declare function __tsn2_io_ref(h: number, ref: boolean): void;

const EV_HEAD = 1, EV_CHUNK = 2, EV_END = 3, EV_ERROR = 4;

interface QItem { kind: number; data: Uint8Array | null; error: unknown }
interface NetReq {
  id: number;
  head: { resolve: (r: NetResponse) => void; reject: (e: unknown) => void } | undefined;  // until the head arrives
  ctrl: object | undefined;          // the body stream's controller
  queue: QItem[];                    // body events not yet handed to the stream
  pull: (() => void) | undefined;    // the waiting receiver's wake-up (received(), below)
  aborted: boolean;                  // abortRequest errored the stream
  waiting: boolean;                  // counted in `waiting` (the watcher is ref'd while > 0)
  signal: AbortSignal | null;
  onAbort: (() => void) | undefined;
}
const reqs = new Map<number, NetReq>();
let watch = -1;
let waiting = 0;

function setWaiting(r: NetReq, w: boolean): void {
  if (r.waiting === w) return;
  r.waiting = w;
  const before = waiting > 0;
  waiting += w ? 1 : -1;
  if (watch >= 0 && before !== waiting > 0) __tsn2_io_ref(watch, waiting > 0);
}
function finish(r: NetReq): void {
  setWaiting(r, false);
  reqs.delete(r.id);
  if (r.signal !== null && r.onAbort !== undefined) r.signal.removeEventListener("abort", r.onAbort);
  r.onAbort = undefined;
}
function lines(s: string): string[] {
  return s.split("\n");
}

// The received bytes as an async iterator (Node: the Readable's async iterator undici reads): all chunks queued so far
// come out as one; the end returns, an error throws; with nothing queued it waits for the next body event.
async function* received(r: NetReq): AsyncGenerator<Uint8Array, void, unknown> {
  for (;;) {
    if (r.queue.length > 0 && r.queue[0].kind === EV_CHUNK) {
      let n = 0;
      let k = 0;
      while (k < r.queue.length && r.queue[k].kind === EV_CHUNK) n += (r.queue[k++].data as Uint8Array).length;
      let d = r.queue[0].data as Uint8Array;
      if (k > 1) {
        d = new Uint8Array(n);
        let at = 0;
        for (let i = 0; i < k; i++) {
          const x = r.queue[i].data as Uint8Array;
          d.set(x, at);
          at += x.length;
        }
      }
      r.queue.splice(0, k);
      yield d;
      continue;
    }
    if (r.queue.length > 0) {
      // the end / error reaches Node's iterator through the Readable's 'end' / 'error' event, emitted on the next tick
      const q = r.queue.shift() as QItem;
      finish(r);
      await new Promise<void>((res) => process.nextTick(res));
      if (q.kind === EV_END) return;
      throw q.error;
    }
    if (!reqs.has(r.id)) return;
    setWaiting(r, true);
    await new Promise<void>((res) => { r.pull = res; });
  }
}
function bodyEvent(r: NetReq, q: QItem): void {
  r.queue.push(q);
  if (r.pull !== undefined) {
    const p = r.pull;
    r.pull = undefined;
    setWaiting(r, false);
    p();
  }
}
// the body stream's pull (undici's `resume`): next chunk, enqueue, again while the stream wants more
function bodyPull(r: NetReq, it: AsyncGenerator<Uint8Array, void, unknown>): () => Promise<undefined> {
  return async () => {
    const c = r.ctrl as object;
    for (;;) {
      let x: IteratorResult<Uint8Array, void>;
      try {
        x = await it.next();
      } catch (e) {
        if (!r.aborted) controllerError(c, e);
        return undefined;
      }
      if (r.aborted) return undefined;
      if (x.done) {
        controllerClose(c);
        return undefined;
      }
      controllerEnqueue(c, x.value);
      __tsn2_net_consumed(r.id, x.value.length);
      const want = controllerDesiredSize(c);
      if (want === null || want <= 0) return undefined;
    }
  };
}

function onEvent(r: NetReq, kind: number): void {
  if (kind === EV_HEAD) {
    const h = r.head;
    if (h === undefined) return;
    r.head = undefined;
    setWaiting(r, false);
    const ls = lines(__tsn2_net_ev_text());
    const status = __tsn2_net_ev_status();
    const redirected = __tsn2_net_ev_redirected();
    const body = createReadableStream((c: object) => { r.ctrl = c; }, bodyPull(r, received(r)), () => {
      if (reqs.has(r.id)) {
        __tsn2_net_cancel(r.id);
        finish(r);
      }
      return Promise.resolve(undefined);
    }, 0, undefined, true);
    h.resolve({ status, statusText: ls[0], url: ls.length > 1 ? ls[1] : "", redirected, headers: ls.slice(2), body: body as unknown as ReadableStream });
    return;
  }
  if (kind === EV_CHUNK) {
    const d = new Uint8Array(__tsn2_net_ev_len());
    __tsn2_net_ev_copy(d);
    bodyEvent(r, { kind, data: d, error: undefined });
    return;
  }
  if (kind === EV_END) {
    if (r.head !== undefined) {
      // no head (cannot happen: the client sends one first); settle as a failure rather than hang
      const h = r.head;
      r.head = undefined;
      finish(r);
      h.reject(fetchError("fetch failed", "", "", ""));
      return;
    }
    bodyEvent(r, { kind, data: null, error: undefined });
    return;
  }
  // EV_ERROR: [message, cause name, cause message, cause code]
  const p = lines(__tsn2_net_ev_text());
  const e = fetchError(p[0], p.length > 1 ? p[1] : "", p.length > 2 ? p[2] : "", p.length > 3 ? p[3] : "");
  if (r.head !== undefined) {
    const h = r.head;
    r.head = undefined;
    finish(r);
    h.reject(e);
    return;
  }
  bodyEvent(r, { kind, data: null, error: e });
}

function onReadable(_events: number): void {
  __tsn2_net_drain();
  for (;;) {
    const kind = __tsn2_net_poll();
    if (kind === 0) break;
    const r = reqs.get(__tsn2_net_ev_id());
    if (r !== undefined) onEvent(r, kind);
  }
}

function abortRequest(r: NetReq, reason: unknown): void {
  if (!reqs.has(r.id)) return;
  __tsn2_net_cancel(r.id);
  const h = r.head;
  r.head = undefined;
  finish(r);
  if (h !== undefined) {
    h.reject(reason);
    return;
  }
  r.queue = [];
  r.aborted = true;
  if (r.ctrl !== undefined) controllerError(r.ctrl, reason);
  if (r.pull !== undefined) {
    const p = r.pull;
    r.pull = undefined;
    p();
  }
}

function netTransport(method: string, url: string, headers: string[], body: Uint8Array | null, redirect: number, signal: AbortSignal | null): Promise<NetResponse> {
  if (watch < 0) {
    watch = __tsn2_io_watch(__tsn2_net_fd(), 1, onReadable);
    __tsn2_io_ref(watch, false);
  }
  let packed = "";
  for (let i = 0; i + 1 < headers.length; i += 2) packed += headers[i] + "\n" + headers[i + 1].replace(/\n/g, " ") + "\n";
  const id = __tsn2_net_start(method, url, packed, body, redirect);
  return new Promise<NetResponse>((resolve, reject) => {
    const r: NetReq = { id, head: { resolve, reject }, ctrl: undefined, queue: [], pull: undefined, aborted: false, waiting: false, signal, onAbort: undefined };
    reqs.set(id, r);
    setWaiting(r, true);
    if (signal !== null) {
      r.onAbort = () => abortRequest(r, signal.reason);
      signal.addEventListener("abort", r.onAbort);
    }
  });
}

setTransport(netTransport);
