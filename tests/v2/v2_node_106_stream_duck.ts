// Third-party / duck-typed stream interop across node:stream & node:stream/promises:
// covers both Stream-subclass third-party streams (readable-stream / tar-stream@2 shape, inheriting Stream.prototype)
// and non-Stream duck-typed streams (streamx / minipass / plain EventEmitter / minimal object shape).
import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import { createWriteStream, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as stream from "node:stream";
import {
  Stream, Readable, Writable, Transform, PassThrough,
  pipeline as pipelineCb, finished as finishedCb, addAbortSignal,
  isReadable, isErrored,
} from "node:stream";
import { pipeline, finished } from "node:stream/promises";
import { gzipSync, createGunzip } from "node:zlib";

const isReadableAny = isReadable as (s: unknown) => boolean | null;
const isWritable = (stream as any).isWritable as (s: unknown) => boolean | null;
const isErroredAny = isErrored as (s: unknown) => boolean;
const isDisturbed = (stream as any).isDisturbed as (s: unknown) => boolean;
const pipelineAny = pipeline as (...a: any[]) => Promise<void>;
const pipelineCbAny = pipelineCb as (...a: any[]) => any;
const finishedAny = finished as (...a: any[]) => Promise<void>;
const finishedCbAny = finishedCb as (...a: any[]) => () => void;
const addAbortSignalAny = addAbortSignal as (s: AbortSignal, x: any) => any;

// 1. readable-stream@3 / tar-stream@2 shaped Writable: extends Stream, has _writableState, overrides .write()/.end()/.destroy()
class LegacyStreamWritable extends Stream {
  chunks: Buffer[] = [];
  ended = false;
  destroyedFlag = false;
  backpressureEvery: number;
  writeCount = 0;
  _wState: any;
  constructor(backpressureEvery = 0) {
    super();
    this.backpressureEvery = backpressureEvery;
    this._wState = {
      ended: false,
      finished: false,
      length: 0,
      errored: null,
      destroyed: false,
      closed: false,
      autoDestroy: true,
      emitClose: true,
      needDrain: false,
      pendingcb: 0,
      errorEmitted: false,
    };
    (this as any)._writableState = this._wState;
  }
  get writable(): boolean {
    return !this._wState.ended && !this._wState.destroyed;
  }
  get destroyed(): boolean {
    return this._wState.destroyed;
  }
  get writableEnded(): boolean {
    return this._wState.ended;
  }
  get writableFinished(): boolean {
    return this._wState.finished;
  }
  get writableNeedDrain(): boolean {
    return this._wState.needDrain;
  }
  write(chunk: any): boolean {
    this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    this.writeCount++;
    if (this.backpressureEvery > 0 && this.writeCount % this.backpressureEvery === 0) {
      this._wState.needDrain = true;
      setImmediate(() => {
        this._wState.needDrain = false;
        this.emit("drain");
      });
      return false;
    }
    return true;
  }
  end(chunk?: any): this {
    if (chunk !== undefined) this.write(chunk);
    if (this.ended) return this;
    this.ended = true;
    this._wState.ended = true;
    process.nextTick(() => {
      if (this._wState.destroyed) return;
      this._wState.finished = true;
      this.emit("finish");
      this._wState.closed = true;
      this.emit("close");
    });
    return this;
  }
  destroy(err?: Error | null): this {
    if (this._wState.destroyed) return this;
    this._wState.destroyed = true;
    this.destroyedFlag = true;
    process.nextTick(() => {
      if (err) {
        this._wState.errored = err;
        this._wState.errorEmitted = true;
        this.emit("error", err);
      }
      this._wState.closed = true;
      this.emit("close");
    });
    return this;
  }
}

// 2. streamx-shaped Writable: does NOT inherit from node:stream.Stream, NO _writableState/_readableState, NO .pipe
class StreamxWritable extends EventEmitter {
  chunks: Buffer[] = [];
  destroyed = false;
  endCalled = false;
  backpressureEvery: number;
  failOnWrite: number;
  writeCount = 0;
  constructor(opts?: { backpressureEvery?: number; failOnWrite?: number }) {
    super();
    this.backpressureEvery = opts?.backpressureEvery ?? 0;
    this.failOnWrite = opts?.failOnWrite ?? 0;
  }
  write(chunk: any): boolean {
    if (this.destroyed) return false;
    this.writeCount++;
    if (this.failOnWrite > 0 && this.writeCount === this.failOnWrite) {
      this.destroy(new Error("streamx-write-fail"));
      return false;
    }
    this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    if (this.backpressureEvery > 0 && this.writeCount % this.backpressureEvery === 0) {
      setImmediate(() => {
        if (!this.destroyed) this.emit("drain");
      });
      return false;
    }
    return true;
  }
  end(chunk?: any): this {
    if (chunk !== undefined) this.write(chunk);
    if (this.endCalled) return this;
    this.endCalled = true;
    process.nextTick(() => {
      if (this.destroyed) return;
      this.emit("finish");
      this.emit("close");
    });
    return this;
  }
  destroy(err?: Error | null): this {
    if (this.destroyed) return this;
    this.destroyed = true;
    process.nextTick(() => {
      if (err) this.emit("error", err);
      this.emit("close");
    });
    return this;
  }
}

// 3. streamx-shaped Readable: does NOT inherit from node:stream.Stream, NO _readableState, HAS pipe/pause/resume/Symbol.asyncIterator
class StreamxReadable extends EventEmitter {
  items: Buffer[];
  idx = 0;
  paused = false;
  destroyed = false;
  ended = false;
  started = false;
  constructor(items: (string | Buffer)[]) {
    super();
    this.items = items.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(x)));
  }
  private pump(): void {
    if (this.paused || this.destroyed || this.ended) return;
    setImmediate(() => {
      while (!this.paused && !this.destroyed && this.idx < this.items.length) {
        const chunk = this.items[this.idx++];
        this.emit("data", chunk);
      }
      if (!this.paused && !this.destroyed && !this.ended && this.idx >= this.items.length) {
        this.ended = true;
        this.emit("end");
        this.emit("close");
      }
    });
  }
  pause(): this {
    this.paused = true;
    return this;
  }
  resume(): this {
    this.paused = false;
    this.pump();
    return this;
  }
  pipe(dest: any, opts?: { end?: boolean }): any {
    const onData = (chunk: Buffer) => {
      if (dest.write(chunk) === false) {
        this.pause();
        dest.once("drain", () => this.resume());
      }
    };
    const onEnd = () => {
      if (!opts || opts.end !== false) dest.end();
    };
    this.on("data", onData);
    this.once("end", onEnd);
    this.started = true;
    this.pump();
    return dest;
  }
  destroy(err?: Error | null): this {
    if (this.destroyed) return this;
    this.destroyed = true;
    process.nextTick(() => {
      if (err) this.emit("error", err);
      this.emit("close");
    });
    return this;
  }
  async *[Symbol.asyncIterator](): AsyncGenerator<Buffer> {
    while (this.idx < this.items.length && !this.destroyed) {
      yield this.items[this.idx++];
    }
  }
}

// 4. streamx-shaped Duplex/Transform (uppercases ASCII chunks, NO Stream inheritance, NO _readableState/_writableState)
class StreamxUpperDuplex extends EventEmitter {
  destroyed = false;
  paused = false;
  outQueue: Buffer[] = [];
  dest: any = null;
  endedInput = false;
  write(chunk: any): boolean {
    if (this.destroyed) return false;
    const up = Buffer.from(String(chunk).toUpperCase());
    if (this.dest && !this.paused) {
      if (this.dest.write(up) === false) {
        this.paused = true;
        this.dest.once("drain", () => {
          this.paused = false;
          this.flushQueue();
          this.emit("drain");
        });
        return false;
      }
      return true;
    }
    this.outQueue.push(up);
    return true;
  }
  private flushQueue(): void {
    while (!this.paused && !this.destroyed && this.dest && this.outQueue.length > 0) {
      const c = this.outQueue.shift()!;
      if (this.dest.write(c) === false) {
        this.paused = true;
        this.dest.once("drain", () => {
          this.paused = false;
          this.flushQueue();
          this.emit("drain");
        });
        return;
      }
    }
    if (this.endedInput && this.outQueue.length === 0 && !this.destroyed) {
      this.emit("end");
      this.emit("finish");
      this.emit("close");
    }
  }
  end(chunk?: any): this {
    if (chunk !== undefined) this.write(chunk);
    this.endedInput = true;
    process.nextTick(() => this.flushQueue());
    return this;
  }
  pause(): this { this.paused = true; return this; }
  resume(): this { this.paused = false; this.flushQueue(); return this; }
  pipe(dest: any, _opts?: { end?: boolean }): any {
    this.dest = dest;
    this.flushQueue();
    return dest;
  }
  destroy(err?: Error | null): this {
    if (this.destroyed) return this;
    this.destroyed = true;
    process.nextTick(() => {
      if (err) this.emit("error", err);
      this.emit("close");
    });
    return this;
  }
}

// 5. Minimal plain-object duck writable (no EventEmitter, no prependListener, no off, no destroy — only close)
function makeMinimalWritable() {
  const listeners: Record<string, ((...a: any[]) => void)[]> = {};
  const chunks: Buffer[] = [];
  let closed = false;
  const obj: any = {
    chunks,
    writable: true,
    on(e: string, fn: (...a: any[]) => void) { (listeners[e] ||= []).push(fn); return obj; },
    once(e: string, fn: (...a: any[]) => void) {
      const w = (...a: any[]) => { obj.removeListener(e, w); fn(...a); };
      return obj.on(e, w);
    },
    removeListener(e: string, fn: (...a: any[]) => void) {
      if (listeners[e]) listeners[e] = listeners[e].filter((x) => x !== fn);
      return obj;
    },
    emit(e: string, ...a: any[]) {
      for (const fn of [...(listeners[e] || [])]) fn(...a);
      return true;
    },
    write(c: any) {
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c)));
      return true;
    },
    end() {
      process.nextTick(() => {
        obj.writable = false;
        obj.emit("finish");
        obj.close();
      });
    },
    close() {
      if (closed) return;
      closed = true;
      obj.emit("close");
    },
  };
  return obj;
}

async function main() {
  const payload = Buffer.from("hello-streamduck-".repeat(200));
  const gz = gzipSync(payload);
  const gzChunks: Buffer[] = [];
  for (let i = 0; i < gz.length; i += 37) gzChunks.push(gz.subarray(i, i + 37));
  const expectedSha = createHash("sha256").update(payload).digest("hex");

  // (1) Legacy Stream-subclass Writable as sink: Readable.from -> Transform -> createGunzip() -> LegacyStreamWritable (with backpressure)
  {
    const hash = createHash("sha256");
    const passthroughHash = new Transform({
      transform(chunk: Buffer, _enc, cb) { hash.update(chunk); cb(null, chunk); },
    });
    const sink = new LegacyStreamWritable(2);
    await pipelineAny(Readable.from(gzChunks), passthroughHash, createGunzip(), sink);
    const out = Buffer.concat(sink.chunks);
    const outSha = createHash("sha256").update(out).digest("hex");
    console.log("1.legacy-gunzip-sink:", out.length === payload.length, outSha === expectedSha, sink.ended, sink.writeCount > 0);
  }

  // (2) streamx Writable as sink: Readable.from -> Transform -> createGunzip() -> StreamxWritable (with backpressure)
  {
    const sink = new StreamxWritable({ backpressureEvery: 1 });
    const pt = new PassThrough();
    await pipelineAny(Readable.from(gzChunks), pt, createGunzip(), sink);
    const out = Buffer.concat(sink.chunks);
    const outSha = createHash("sha256").update(out).digest("hex");
    console.log("2.streamx-gunzip-sink:", out.length === payload.length, outSha === expectedSha, sink.endCalled, sink instanceof Stream);
  }

  // (3) streamx Writable mid-stream error propagation & upstream destroy
  {
    let upstreamDestroyed = false;
    const src = new Readable({
      read() { this.push(Buffer.from("chunk-data")); },
      destroy(err, cb) { upstreamDestroyed = true; cb(err); },
    });
    const sink = new StreamxWritable({ failOnWrite: 3 });
    let errMsg = "";
    try {
      await pipelineAny(src, sink);
    } catch (e: any) {
      errMsg = e.message;
    }
    console.log("3.streamx-sink-error:", errMsg, upstreamDestroyed, sink.destroyed);
  }

  // (4) streamx Readable as short-lived source -> createWriteStream AND -> Transform -> createWriteStream (tar entry pattern)
  {
    const dir = mkdtempSync(path.join(tmpdir(), "tsn-streamduck-"));
    try {
      const results: string[] = [];
      for (let i = 0; i < 4; i++) {
        const parts = [`entry-${i}:`, "alpha-", "beta-", "gamma"];
        const f1 = path.join(dir, `direct-${i}.txt`);
        await pipelineAny(new StreamxReadable(parts), createWriteStream(f1));
        const f2 = path.join(dir, `hashed-${i}.txt`);
        const h = createHash("sha256");
        const hashing = new Transform({
          transform(chunk: Buffer, _enc, cb) { h.update(chunk); cb(null, chunk); },
        });
        await pipelineAny(new StreamxReadable(parts), hashing, createWriteStream(f2));
        const c1 = readFileSync(f1, "utf8");
        const c2 = readFileSync(f2, "utf8");
        const expected = parts.join("");
        const ok = c1 === expected && c2 === expected && h.digest("hex") === createHash("sha256").update(expected).digest("hex");
        results.push(`${i}:${ok}`);
      }
      console.log("4.streamx-readable-entries:", results.join(","));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  // (5) streamx Duplex in the middle: Readable.from -> StreamxUpperDuplex -> StreamxWritable
  {
    const mid = new StreamxUpperDuplex();
    const sink = new StreamxWritable({ backpressureEvery: 2 });
    await pipelineAny(Readable.from(["ab", "cd", "ef", "gh"]), mid, sink);
    console.log("5.streamx-duplex-mid:", Buffer.concat(sink.chunks).toString("utf8"));
  }

  // (6) streamx Readable -> async generator fn -> StreamxWritable (fromReadable + pumpToNode)
  {
    const sink = new StreamxWritable({ backpressureEvery: 2 });
    await pipelineAny(
      new StreamxReadable(["one", "two", "three"]),
      async function* (src: AsyncIterable<Buffer>) {
        for await (const chunk of src) {
          yield Buffer.from("[" + chunk.toString("utf8") + "]");
        }
      },
      sink,
    );
    console.log("6.streamx-asyncgen:", Buffer.concat(sink.chunks).toString("utf8"));
  }

  // (7) Sync iterable -> StreamxWritable
  {
    const sink = new StreamxWritable();
    await pipelineAny(["x", "y", "z"], sink);
    console.log("7.sync-iter-to-streamx:", Buffer.concat(sink.chunks).toString("utf8"));
  }

  // (8) Callback stream.pipeline with duck streams (variadic + array form)
  {
    const sink1 = new StreamxWritable();
    const ret1 = await new Promise<any>((resolve, reject) => {
      const r = pipelineCbAny(Readable.from(["cb", "1"]), sink1, (err: any) => {
        if (err) reject(err);
        else resolve(r);
      });
    });
    const sink2 = new LegacyStreamWritable();
    await new Promise<void>((resolve, reject) => {
      pipelineCbAny([Readable.from(["cb", "2"]), sink2], (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });
    console.log("8.pipeline-cb:", Buffer.concat(sink1.chunks).toString("utf8"), ret1 === sink1, Buffer.concat(sink2.chunks).toString("utf8"));
  }

  // (9) pipeline options parsing: { end: false } MUST still be parsed as options (sink.end NOT called), while duck sink is NOT popped
  {
    const sink = new StreamxWritable();
    await pipelineAny(Readable.from(["no", "end"]), sink, { end: false });
    console.log("9.options-end-false:", Buffer.concat(sink.chunks).toString("utf8"), sink.endCalled);
  }

  // (10) Minimal plain-object duck writable (no EventEmitter, no prependListener, no off, no destroy)
  {
    const min = makeMinimalWritable();
    await pipelineAny(Readable.from(["min", "imal"]), min);
    console.log("10.minimal-duck:", Buffer.concat(min.chunks).toString("utf8"));
  }

  // (11) Readable.prototype.pipe(duckWritable) and Stream.prototype.pipe(duckWritable) with backpressure
  {
    const sinkA = new StreamxWritable({ backpressureEvery: 1 });
    const srcA = Readable.from(["r1", "r2", "r3"]);
    srcA.pipe(sinkA as any);
    await finishedAny(sinkA);

    const sinkB = new StreamxWritable({ backpressureEvery: 1 }) as any;
    sinkB.writable = true;
    const srcB = new Stream() as any;
    srcB.readable = true;
    let pauses = 0;
    let resumes = 0;
    srcB.pause = () => { pauses++; };
    srcB.resume = () => { resumes++; };
    srcB.pipe(sinkB);
    srcB.emit("data", "s1");
    await new Promise((r) => setImmediate(r));
    srcB.emit("data", "s2");
    await new Promise((r) => setImmediate(r));
    srcB.emit("end");
    await finishedAny(sinkB);
    console.log("11.direct-pipe:", Buffer.concat(sinkA.chunks).toString("utf8"), Buffer.concat(sinkB.chunks).toString("utf8"), pauses, resumes);
  }

  // (12) finished() (callback & promise) on duck streams: normal, error, premature close
  {
    const wOk = new StreamxWritable();
    const pCb = new Promise<string>((resolve) => {
      finishedCbAny(wOk, (err: any) => resolve(err ? err.message : "ok"));
    });
    wOk.end("done");
    const rCb = await pCb;

    const wErr = new StreamxWritable();
    const pErr = finishedAny(wErr).then(() => "ok", (e: any) => e.message);
    wErr.destroy(new Error("boom-eos"));
    const rErr = await pErr;

    const rPrem = new StreamxReadable(["never"]);
    const pPrem = finishedAny(rPrem).then(() => "ok", (e: any) => e.code);
    rPrem.emit("close");
    const resPrem = await pPrem;

    const lwPrem = new LegacyStreamWritable();
    const pLwPrem = finishedAny(lwPrem).then(() => "ok", (e: any) => e.code);
    lwPrem.emit("close");
    const resLwPrem = await pLwPrem;

    console.log("12.finished:", rCb, rErr, resPrem, resLwPrem);
  }

  // (13) isReadable / isWritable / isErrored / isDisturbed / addAbortSignal + pipeline({ signal })
  {
    const sxW = new StreamxWritable();
    const sxR = new StreamxReadable(["a"]);
    const lgW = new LegacyStreamWritable();
    const duckR = { readable: true, pipe() {}, on() {}, readableDidRead: true };
    const duckW = { writable: true, write() { return true; }, on() {} };
    console.log("13a.predicates:",
      isReadableAny(sxW), isWritable(sxW), isErroredAny(sxW), isDisturbed(sxW),
      isReadableAny(sxR), isWritable(sxR),
      isReadableAny(lgW), isWritable(lgW),
      isReadableAny(duckR), isDisturbed(duckR),
      isWritable(duckW),
    );

    const ac = new AbortController();
    let abortedReason: unknown = null;
    const sxAbort = new StreamxWritable();
    sxAbort.on("error", (e: any) => { abortedReason = e.name + ":" + e.cause; });
    addAbortSignalAny(ac.signal, sxAbort);
    ac.abort("halt");
    await new Promise((r) => process.nextTick(r));
    console.log("13b.addAbortSignal:", abortedReason, sxAbort.destroyed);

    const ac2 = new AbortController();
    const neverSrc = new Readable({ read() {} });
    const sxSink = new StreamxWritable();
    const pAbort = pipelineAny(neverSrc, sxSink, { signal: ac2.signal }).then(
      () => "ok",
      (e: any) => e.name + ":" + e.code + ":" + e.cause,
    );
    setImmediate(() => ac2.abort("cancel"));
    console.log("13c.pipeline-signal:", await pAbort, sxSink.destroyed);
  }
}

main().catch((e) => {
  console.error("UNHANDLED:", e);
  process.exit(1);
});
