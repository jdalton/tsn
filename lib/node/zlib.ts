// node:zlib (v2 built-in module): a port of Node 24's lib/zlib.js. The streams (Deflate, Inflate, Gzip, Gunzip, DeflateRaw,
// InflateRaw, Unzip, BrotliCompress, BrotliDecompress) are Transforms over a native context (rt/tsn2_zlib.h: Node's
// ZlibContext / BrotliEncoderContext / BrotliDecoderContext over the system libz / libbrotli). The convenience functions
// (gzip / gzipSync, ...) and crc32 are Node's.
//
// Differences: Node runs an asynchronous write on the thread pool; here the work runs in an immediate (setImmediate), so the
// callback order against I/O and timers is the order of a fast thread pool. zstd (ZstdCompress / ZstdDecompress and their
// functions) exist with Node's names and say not supported yet when used.
import { Transform, __eos } from "./internal/streams.ts";
import type { TransformCallback, StreamCallback } from "./internal/streams.ts";
import { Buffer, kMaxLength } from "./buffer.ts";
import { ArrayBuffer, Uint8Array, Uint32Array } from "./internal/bytes.ts";
import { invalidArgType, outOfRange, codedError, codedRangeError } from "./internal/errors.ts";

declare function __tsn2_zlib_new(ctx: unknown, mode: number): void;
declare function __tsn2_zlib_init(ctx: unknown, windowBits: number, level: number, memLevel: number, strategy: number, dictionary: unknown): number;
declare function __tsn2_brotli_init(ctx: unknown, params: unknown): number;
declare function __tsn2_zlib_zstd_init(ctx: unknown, params: unknown, pledged: number): number;
declare function __tsn2_zlib_write(ctx: unknown, flush: number, input: unknown, inOff: number, inLen: number, out: unknown, outOff: number, outLen: number, state: unknown): number;
declare function __tsn2_zlib_error(ctx: unknown): [string, string, number];
declare function __tsn2_zlib_reset(ctx: unknown): number;
declare function __tsn2_zlib_params(ctx: unknown, level: number, strategy: number): number;
declare function __tsn2_zlib_close(ctx: unknown): void;
declare function __tsn2_zlib_crc32(data: unknown, value: number): number;
declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_emit_warning_text(text: string): void;

export const constants = Object.freeze({
  Z_NO_FLUSH: 0, Z_PARTIAL_FLUSH: 1, Z_SYNC_FLUSH: 2, Z_FULL_FLUSH: 3, Z_FINISH: 4, Z_BLOCK: 5, Z_OK: 0, Z_STREAM_END: 1,
  Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_MEM_ERROR: -4, Z_BUF_ERROR: -5, Z_VERSION_ERROR: -6,
  Z_NO_COMPRESSION: 0, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, Z_FILTERED: 1, Z_HUFFMAN_ONLY: 2,
  Z_RLE: 3, Z_FIXED: 4, Z_DEFAULT_STRATEGY: 0, ZLIB_VERNUM: 4897, DEFLATE: 1, INFLATE: 2, GZIP: 3, GUNZIP: 4, DEFLATERAW: 5,
  INFLATERAW: 6, UNZIP: 7, BROTLI_DECODE: 8, BROTLI_ENCODE: 9, ZSTD_DECOMPRESS: 11, ZSTD_COMPRESS: 10, Z_MIN_WINDOWBITS: 8,
  Z_MAX_WINDOWBITS: 15, Z_DEFAULT_WINDOWBITS: 15, Z_MIN_CHUNK: 64, Z_MAX_CHUNK: Infinity, Z_DEFAULT_CHUNK: 16384,
  Z_MIN_MEMLEVEL: 1, Z_MAX_MEMLEVEL: 9, Z_DEFAULT_MEMLEVEL: 8, Z_MIN_LEVEL: -1, Z_MAX_LEVEL: 9, Z_DEFAULT_LEVEL: -1,
  BROTLI_OPERATION_PROCESS: 0, BROTLI_OPERATION_FLUSH: 1, BROTLI_OPERATION_FINISH: 2, BROTLI_OPERATION_EMIT_METADATA: 3,
  BROTLI_PARAM_MODE: 0, BROTLI_MODE_GENERIC: 0, BROTLI_MODE_TEXT: 1, BROTLI_MODE_FONT: 2, BROTLI_DEFAULT_MODE: 0,
  BROTLI_PARAM_QUALITY: 1, BROTLI_MIN_QUALITY: 0, BROTLI_MAX_QUALITY: 11, BROTLI_DEFAULT_QUALITY: 11, BROTLI_PARAM_LGWIN: 2,
  BROTLI_MIN_WINDOW_BITS: 10, BROTLI_MAX_WINDOW_BITS: 24, BROTLI_LARGE_MAX_WINDOW_BITS: 30, BROTLI_DEFAULT_WINDOW: 22,
  BROTLI_PARAM_LGBLOCK: 3, BROTLI_MIN_INPUT_BLOCK_BITS: 16, BROTLI_MAX_INPUT_BLOCK_BITS: 24,
  BROTLI_PARAM_DISABLE_LITERAL_CONTEXT_MODELING: 4, BROTLI_PARAM_SIZE_HINT: 5, BROTLI_PARAM_LARGE_WINDOW: 6,
  BROTLI_PARAM_NPOSTFIX: 7, BROTLI_PARAM_NDIRECT: 8, BROTLI_DECODER_RESULT_ERROR: 0, BROTLI_DECODER_RESULT_SUCCESS: 1,
  BROTLI_DECODER_RESULT_NEEDS_MORE_INPUT: 2, BROTLI_DECODER_RESULT_NEEDS_MORE_OUTPUT: 3,
  BROTLI_DECODER_PARAM_DISABLE_RING_BUFFER_REALLOCATION: 0, BROTLI_DECODER_PARAM_LARGE_WINDOW: 1, BROTLI_DECODER_NO_ERROR: 0,
  BROTLI_DECODER_SUCCESS: 1, BROTLI_DECODER_NEEDS_MORE_INPUT: 2, BROTLI_DECODER_NEEDS_MORE_OUTPUT: 3,
  BROTLI_DECODER_ERROR_FORMAT_EXUBERANT_NIBBLE: -1, BROTLI_DECODER_ERROR_FORMAT_RESERVED: -2,
  BROTLI_DECODER_ERROR_FORMAT_EXUBERANT_META_NIBBLE: -3, BROTLI_DECODER_ERROR_FORMAT_SIMPLE_HUFFMAN_ALPHABET: -4,
  BROTLI_DECODER_ERROR_FORMAT_SIMPLE_HUFFMAN_SAME: -5, BROTLI_DECODER_ERROR_FORMAT_CL_SPACE: -6,
  BROTLI_DECODER_ERROR_FORMAT_HUFFMAN_SPACE: -7, BROTLI_DECODER_ERROR_FORMAT_CONTEXT_MAP_REPEAT: -8,
  BROTLI_DECODER_ERROR_FORMAT_BLOCK_LENGTH_1: -9, BROTLI_DECODER_ERROR_FORMAT_BLOCK_LENGTH_2: -10,
  BROTLI_DECODER_ERROR_FORMAT_TRANSFORM: -11, BROTLI_DECODER_ERROR_FORMAT_DICTIONARY: -12,
  BROTLI_DECODER_ERROR_FORMAT_WINDOW_BITS: -13, BROTLI_DECODER_ERROR_FORMAT_PADDING_1: -14,
  BROTLI_DECODER_ERROR_FORMAT_PADDING_2: -15, BROTLI_DECODER_ERROR_FORMAT_DISTANCE: -16,
  BROTLI_DECODER_ERROR_FORMAT_BLOCK_SWITCH: -17, BROTLI_DECODER_ERROR_DICTIONARY_NOT_SET: -19,
  BROTLI_DECODER_ERROR_INVALID_ARGUMENTS: -20, BROTLI_DECODER_ERROR_ALLOC_CONTEXT_MODES: -21,
  BROTLI_DECODER_ERROR_ALLOC_TREE_GROUPS: -22, BROTLI_DECODER_ERROR_ALLOC_CONTEXT_MAP: -25,
  BROTLI_DECODER_ERROR_ALLOC_RING_BUFFER_1: -26, BROTLI_DECODER_ERROR_ALLOC_RING_BUFFER_2: -27,
  BROTLI_DECODER_ERROR_ALLOC_BLOCK_TYPE_TREES: -30, BROTLI_DECODER_ERROR_UNREACHABLE: -31, ZSTD_e_continue: 0, ZSTD_e_flush: 1,
  ZSTD_e_end: 2, ZSTD_fast: 1, ZSTD_dfast: 2, ZSTD_greedy: 3, ZSTD_lazy: 4, ZSTD_lazy2: 5, ZSTD_btlazy2: 6, ZSTD_btopt: 7,
  ZSTD_btultra: 8, ZSTD_btultra2: 9, ZSTD_c_compressionLevel: 100, ZSTD_c_windowLog: 101, ZSTD_c_hashLog: 102,
  ZSTD_c_chainLog: 103, ZSTD_c_searchLog: 104, ZSTD_c_minMatch: 105, ZSTD_c_targetLength: 106, ZSTD_c_strategy: 107,
  ZSTD_c_enableLongDistanceMatching: 160, ZSTD_c_ldmHashLog: 161, ZSTD_c_ldmMinMatch: 162, ZSTD_c_ldmBucketSizeLog: 163,
  ZSTD_c_ldmHashRateLog: 164, ZSTD_c_contentSizeFlag: 200, ZSTD_c_checksumFlag: 201, ZSTD_c_dictIDFlag: 202,
  ZSTD_c_nbWorkers: 400, ZSTD_c_jobSize: 401, ZSTD_c_overlapLog: 402, ZSTD_d_windowLogMax: 100, ZSTD_CLEVEL_DEFAULT: 3,
  ZSTD_error_no_error: 0, ZSTD_error_GENERIC: 1, ZSTD_error_prefix_unknown: 10, ZSTD_error_version_unsupported: 12,
  ZSTD_error_frameParameter_unsupported: 14, ZSTD_error_frameParameter_windowTooLarge: 16,
  ZSTD_error_corruption_detected: 20, ZSTD_error_checksum_wrong: 22, ZSTD_error_literals_headerWrong: 24,
  ZSTD_error_dictionary_corrupted: 30, ZSTD_error_dictionary_wrong: 32, ZSTD_error_dictionaryCreation_failed: 34,
  ZSTD_error_parameter_unsupported: 40, ZSTD_error_parameter_combination_unsupported: 41,
  ZSTD_error_parameter_outOfBound: 42, ZSTD_error_tableLog_tooLarge: 44, ZSTD_error_maxSymbolValue_tooLarge: 46,
  ZSTD_error_maxSymbolValue_tooSmall: 48, ZSTD_error_stabilityCondition_notRespected: 50, ZSTD_error_stage_wrong: 60,
  ZSTD_error_init_missing: 62, ZSTD_error_memory_allocation: 64, ZSTD_error_workSpace_tooSmall: 66,
  ZSTD_error_dstSize_tooSmall: 70, ZSTD_error_srcSize_wrong: 72, ZSTD_error_dstBuffer_null: 74,
  ZSTD_error_noForwardProgress_destFull: 80, ZSTD_error_noForwardProgress_inputEmpty: 82,
});

const Z_NO_FLUSH = 0, Z_PARTIAL_FLUSH = 1, Z_SYNC_FLUSH = 2, Z_FULL_FLUSH = 3, Z_FINISH = 4, Z_BLOCK = 5;
const Z_MIN_CHUNK = 64, Z_DEFAULT_CHUNK = 16384;
const Z_MIN_WINDOWBITS = 8, Z_MAX_WINDOWBITS = 15, Z_DEFAULT_WINDOWBITS = 15;
const Z_MIN_LEVEL = -1, Z_MAX_LEVEL = 9, Z_DEFAULT_COMPRESSION = -1;
const Z_MIN_MEMLEVEL = 1, Z_MAX_MEMLEVEL = 9, Z_DEFAULT_MEMLEVEL = 8;
const Z_DEFAULT_STRATEGY = 0, Z_FIXED = 4;
const DEFLATE = 1, INFLATE = 2, GZIP = 3, GUNZIP = 4, DEFLATERAW = 5, INFLATERAW = 6, UNZIP = 7, BROTLI_DECODE = 8, BROTLI_ENCODE = 9;
const BROTLI_OPERATION_PROCESS = 0, BROTLI_OPERATION_FLUSH = 1, BROTLI_OPERATION_FINISH = 2, BROTLI_OPERATION_EMIT_METADATA = 3;
const kMaxBrotliParam = 8;
const ZSTD_COMPRESS = 10, ZSTD_DECOMPRESS = 11, ZSTD_e_continue = 0, ZSTD_e_flush = 1, ZSTD_e_end = 2;
const kMaxZstdCParam = 402, kMaxZstdDParam = 100;

// zlib.codes: the return codes both ways
export const codes: Record<string, string | number> = {
  Z_OK: 0, Z_STREAM_END: 1, Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_MEM_ERROR: -4,
  Z_BUF_ERROR: -5, Z_VERSION_ERROR: -6,
};
for (const ckey of Object.keys(codes)) codes[codes[ckey] as number] = ckey;

// [lower, upper] of the flush flags of zlib / brotli / zstd
const FLUSH_BOUND = [[Z_NO_FLUSH, Z_BLOCK], [BROTLI_OPERATION_PROCESS, BROTLI_OPERATION_EMIT_METADATA], [0, 2]];
const FLUSH_BOUND_IDX_NORMAL = 0, FLUSH_BOUND_IDX_BROTLI = 1, FLUSH_BOUND_IDX_ZSTD = 2;

// zero-length chunks that carry a flush flag from flush() to _transform (Node marks them with a symbol; here they are
// recognised by identity)
const kFlushBuffers: Buffer[] = [];
{
  const dummyArrayBuffer = new ArrayBuffer(0);
  for (let f = 0; f <= 5; f++) kFlushBuffers.push(Buffer.from(dummyArrayBuffer));
}
function flushFlagOf(chunk: unknown): number {
  for (let f = 0; f < kFlushBuffers.length; f++) if (kFlushBuffers[f] === chunk) return f;
  return -1;
}

// how much a flush flag flushes (maxFlush keeps the stronger one)
const flushiness: number[] = [];
{
  const list = [Z_NO_FLUSH, Z_BLOCK, Z_PARTIAL_FLUSH, Z_SYNC_FLUSH, Z_FULL_FLUSH, Z_FINISH];
  for (let i = 0; i < list.length; i++) flushiness[list[i]] = i;
}
function maxFlush(a: number, b: number): number {
  return flushiness[a] > flushiness[b] ? a : b;
}

function bufferTooLarge(max: number): RangeError {
  return codedRangeError("ERR_BUFFER_TOO_LARGE", `Cannot create a Buffer larger than ${max} bytes`);
}

// checkFiniteNumber: false for undefined / NaN, throws for a non-number or an infinite number
function checkFiniteNumber(n: unknown, name: string): boolean {
  if (n === undefined) return false;
  if (typeof n === "number" && isFinite(n)) return true;
  if (typeof n === "number" && n !== n) return false;
  if (typeof n !== "number") throw invalidArgType(name, "number", n);
  throw outOfRange(name, "a finite number", n);
}
function checkRangesOrGetDefault(n: unknown, name: string, lower: number, upper: number, def?: number): number {
  if (!checkFiniteNumber(n, name)) return def as number;
  const x = n as number;
  if (x < lower || x > upper) throw outOfRange(name, `>= ${lower} and <= ${upper}`, x);
  return x;
}

function isArrayBufferView(v: unknown): boolean {
  return ArrayBuffer.isView(v);
}

// ---- the native handle (Node's binding.Zlib / BrotliEncoder / BrotliDecoder) ----
class ZlibHandle {
  ctx: Uint8Array | null;
  owner: ZlibBase | null = null;
  writeState: Uint32Array;
  // processChunk's bookkeeping (Node keeps it on the handle too)
  buffer: Uint8Array | null = null;
  cb: (() => void) | null = null;
  availOutBefore = 0;
  availInBefore = 0;
  inOff = 0;
  flushFlag = 0;
  writeInProgress = false;
  pendingClose = false;

  constructor(mode: number, writeState: Uint32Array) {
    this.ctx = new Uint8Array(8);
    this.writeState = writeState;
    __tsn2_zlib_new(this.ctx, mode);
  }

  // 0 ok, else the error went to the owner (zlibOnError)
  private check(rc: number): boolean {
    if (rc === 0) return true;
    const e = __tsn2_zlib_error(this.ctx);
    zlibOnError(this, e[0], e[1], e[2]);
    return false;
  }

  writeSync(flush: number, input: Uint8Array, inOff: number, inLen: number, out: Uint8Array, outOff: number, outLen: number): void {
    this.check(__tsn2_zlib_write(this.ctx, flush, input, inOff, inLen, out, outOff, outLen, this.writeState));
  }

  // the work runs in an immediate (Node: the thread pool), then processCallback, unless it failed
  write(flush: number, input: Uint8Array, inOff: number, inLen: number, out: Uint8Array, outOff: number, outLen: number): void {
    this.writeInProgress = true;
    setImmediate(() => {
      this.writeInProgress = false;
      if (this.ctx === null) return;
      const ok = this.check(__tsn2_zlib_write(this.ctx, flush, input, inOff, inLen, out, outOff, outLen, this.writeState));
      if (ok) processCallback(this);
      if (this.pendingClose) this.close();
    });
  }

  reset(): void {
    if (this.ctx !== null) this.check(__tsn2_zlib_reset(this.ctx));
  }

  params(level: number, strategy: number): void {
    if (this.ctx !== null) this.check(__tsn2_zlib_params(this.ctx, level, strategy));
  }

  close(): void {
    if (this.writeInProgress) {
      this.pendingClose = true;
      return;
    }
    this.pendingClose = false;
    if (this.ctx !== null) {
      __tsn2_zlib_close(this.ctx);
      this.ctx = null;
    }
  }
}

// zlibOnError: Node's error object (genericNodeError with errno and code), the stream destroyed with it
function zlibOnError(handle: ZlibHandle, message: string, code: string, errno: number): void {
  const self = handle.owner as ZlibBase;
  const error = new Error(message) as Error & { errno: number; code: string };
  error.errno = errno;
  error.code = code;
  self.destroy(error);
  self.__kError = error;
}

export interface ZlibOptions {
  flush?: number;
  finishFlush?: number;
  chunkSize?: number;
  windowBits?: number;
  level?: number;
  memLevel?: number;
  strategy?: number;
  dictionary?: unknown;
  info?: boolean;
  maxOutputLength?: number;
  params?: Record<string, number | boolean>;
  [k: string]: unknown;
}

let bytesReadWarned = false;

export class ZlibBase extends Transform {
  __kError: Error | null = null;
  bytesWritten = 0;
  _handle: ZlibHandle | null;
  _outBuffer: Buffer;
  _outOffset = 0;
  _chunkSize: number;
  _defaultFlushFlag: number;
  _finishFlushFlag: number;
  _defaultFullFlushFlag: number;
  _info: unknown;
  _maxOutputLength: number;
  _writeState: Uint32Array;

  constructor(opts: ZlibOptions | undefined | null, mode: number, handle: ZlibHandle, flush: number, finishFlush: number, fullFlush: number) {
    let chunkSize = Z_DEFAULT_CHUNK;
    let maxOutputLength = kMaxLength;
    const flushBoundIdx = mode === BROTLI_ENCODE || mode === BROTLI_DECODE ? FLUSH_BOUND_IDX_BROTLI : mode === ZSTD_COMPRESS || mode === ZSTD_DECOMPRESS ? FLUSH_BOUND_IDX_ZSTD : FLUSH_BOUND_IDX_NORMAL;
    let o: ZlibOptions | undefined | null = opts;
    if (o) {
      chunkSize = o.chunkSize as number;
      if (!checkFiniteNumber(chunkSize, "options.chunkSize")) {
        chunkSize = Z_DEFAULT_CHUNK;
      } else if (chunkSize < Z_MIN_CHUNK) {
        throw outOfRange("options.chunkSize", `>= ${Z_MIN_CHUNK}`, chunkSize);
      }
      flush = checkRangesOrGetDefault(o.flush, "options.flush", FLUSH_BOUND[flushBoundIdx][0], FLUSH_BOUND[flushBoundIdx][1], flush);
      finishFlush = checkRangesOrGetDefault(o.finishFlush, "options.finishFlush", FLUSH_BOUND[flushBoundIdx][0], FLUSH_BOUND[flushBoundIdx][1], finishFlush);
      maxOutputLength = checkRangesOrGetDefault(o.maxOutputLength, "options.maxOutputLength", 1, kMaxLength, kMaxLength);
      if (o.encoding || o.objectMode || o.writableObjectMode) {
        o = Object.assign({}, o);
        o.encoding = null;
        o.objectMode = false;
        o.writableObjectMode = false;
      }
    }
    super(Object.assign({ autoDestroy: true }, o));
    this._handle = handle;
    handle.owner = this;
    this._writeState = handle.writeState;
    this._outBuffer = Buffer.allocUnsafe(chunkSize);
    this._chunkSize = chunkSize;
    this._defaultFlushFlag = flush;
    this._finishFlushFlag = finishFlush;
    this._defaultFullFlushFlag = fullFlush;
    this._info = o ? o.info : undefined;
    this._maxOutputLength = maxOutputLength;
  }

  get _closed(): boolean {
    return !this._handle;
  }

  // deprecated (DEP0108)
  get bytesRead(): number {
    if (!bytesReadWarned) {
      bytesReadWarned = true;
      __tsn2_emit_warning_text("[DEP0108] DeprecationWarning: zlib.bytesRead is deprecated and will change its meaning in the future. Use zlib.bytesWritten instead.");
    }
    return this.bytesWritten;
  }

  reset(): void {
    if (!this._handle) throw codedError("ERR_INTERNAL_ASSERTION", "zlib binding closed");
    this._handle.reset();
  }

  _flush(callback: TransformCallback): void {
    this._transform(Buffer.alloc(0), "", callback);
  }

  _final(callback: StreamCallback): void {
    callback();
  }

  flush(kind?: unknown, callback?: () => void): void {
    if (typeof kind === "function" || (kind === undefined && !callback)) {
      callback = kind as (() => void) | undefined;
      kind = this._defaultFullFlushFlag;
    }
    if (this.writableFinished) {
      if (callback) process.nextTick(callback);
    } else if (this.writableEnded) {
      if (callback) this.once("end", callback);
    } else {
      this.write(kFlushBuffers[kind as number], "", callback);
    }
  }

  close(callback?: (err?: Error | null) => void): void {
    if (callback) __eos(this, null, callback);
    this.destroy();
  }

  _destroy(err: Error | null, callback: (err?: Error | null) => void): void {
    _close(this);
    callback(err);
  }

  _transform(chunk: unknown, encoding: string, cb: TransformCallback): void {
    let flushFlag = this._defaultFlushFlag;
    const carried = flushFlagOf(chunk);
    if (carried !== -1) flushFlag = carried;
    // the last chunk also gets _finishFlushFlag
    if (this.writableEnded && this.writableLength === (chunk as Uint8Array).byteLength) {
      flushFlag = maxFlush(flushFlag, this._finishFlushFlag);
    }
    processChunk(this, chunk as Uint8Array, flushFlag, cb);
  }

  _processChunk(chunk: Uint8Array, flushFlag: number, cb?: TransformCallback): Buffer | undefined {
    if (typeof cb === "function") {
      processChunk(this, chunk, flushFlag, cb);
      return undefined;
    }
    return processChunkSync(this, chunk, flushFlag);
  }
}

function processChunkSync(self: ZlibBase, chunk: Uint8Array, flushFlag: number): Buffer {
  let availInBefore = chunk.byteLength;
  let availOutBefore = self._chunkSize - self._outOffset;
  let inOff = 0;
  let availOutAfter: number;
  let availInAfter: number;
  const buffers: Buffer[] = [];
  let nread = 0;
  let inputRead = 0;
  const state = self._writeState;
  const handle = self._handle as ZlibHandle;
  let buffer = self._outBuffer;
  let offset = self._outOffset;
  const chunkSize = self._chunkSize;

  let error: unknown;
  self.on("error", (er: unknown) => {
    error = er;
  });

  while (true) {
    handle.writeSync(flushFlag, chunk, inOff, availInBefore, buffer, offset, availOutBefore);
    if (error) throw error;
    else if (self.__kError) throw self.__kError;

    availOutAfter = state[0];
    availInAfter = state[1];

    const inDelta = availInBefore - availInAfter;
    inputRead += inDelta;

    const have = availOutBefore - availOutAfter;
    if (have > 0) {
      const out = buffer.slice(offset, offset + have);
      offset += have;
      buffers.push(out);
      nread += out.byteLength;
      if (nread > self._maxOutputLength) {
        _close(self);
        throw bufferTooLarge(self._maxOutputLength);
      }
    }

    // exhausted the output buffer, or used all the input: a new one
    if (availOutAfter === 0 || offset >= chunkSize) {
      availOutBefore = chunkSize;
      offset = 0;
      buffer = Buffer.allocUnsafe(chunkSize);
    }

    if (availOutAfter === 0) {
      // not done: process the rest of the input
      inOff += inDelta;
      availInBefore = availInAfter;
    } else {
      break;
    }
  }

  self.bytesWritten = inputRead;
  _close(self);

  if (nread === 0) return Buffer.alloc(0);
  return buffers.length === 1 ? buffers[0] : Buffer.concat(buffers, nread);
}

function processChunk(self: ZlibBase, chunk: Uint8Array, flushFlag: number, cb: TransformCallback): void {
  const handle = self._handle;
  if (!handle) {
    process.nextTick(cb);
    return;
  }
  handle.buffer = chunk;
  handle.cb = cb;
  handle.availOutBefore = self._chunkSize - self._outOffset;
  handle.availInBefore = chunk.byteLength;
  handle.inOff = 0;
  handle.flushFlag = flushFlag;
  handle.write(flushFlag, chunk, 0, handle.availInBefore, self._outBuffer, self._outOffset, handle.availOutBefore);
}

function processCallback(handle: ZlibHandle): void {
  const self = handle.owner as ZlibBase;
  const state = self._writeState;
  const cb = handle.cb as () => void;

  if (self.destroyed) {
    handle.buffer = null;
    cb();
    return;
  }

  const availOutAfter = state[0];
  const availInAfter = state[1];

  const inDelta = handle.availInBefore - availInAfter;
  self.bytesWritten += inDelta;

  const have = handle.availOutBefore - availOutAfter;
  let streamBufferIsFull = false;
  if (have > 0) {
    const out = self._outBuffer.slice(self._outOffset, self._outOffset + have);
    self._outOffset += have;
    streamBufferIsFull = !self.push(out);
  }

  if (self.destroyed) {
    cb();
    return;
  }

  // exhausted the output buffer, or used all the input: a new one
  if (availOutAfter === 0 || self._outOffset >= self._chunkSize) {
    handle.availOutBefore = self._chunkSize;
    self._outOffset = 0;
    self._outBuffer = Buffer.allocUnsafe(self._chunkSize);
  }

  if (availOutAfter === 0) {
    // not done: process the rest of the input (when the reader wants more, if the readable buffer is full)
    handle.inOff += inDelta;
    handle.availInBefore = availInAfter;
    if (!streamBufferIsFull) {
      handle.write(handle.flushFlag, handle.buffer as Uint8Array, handle.inOff, handle.availInBefore, self._outBuffer, self._outOffset, self._chunkSize);
    } else {
      const oldRead = self._read;
      self._read = (n: number) => {
        self._read = oldRead;
        handle.write(handle.flushFlag, handle.buffer as Uint8Array, handle.inOff, handle.availInBefore, self._outBuffer, self._outOffset, self._chunkSize);
        self._read(n);
      };
    }
    return;
  }

  if (availInAfter > 0) {
    // input left but output space too: the stream ended early (only Gunzip / Unzip look past the end)
    self.push(null);
  }

  // finished with the chunk
  handle.buffer = null;
  cb();
}

function _close(engine: ZlibBase): void {
  if (engine._handle) engine._handle.close();
  engine._handle = null;
}

// ---- zlib streams ----
export class Zlib extends ZlibBase {
  _level: number;
  _strategy: number;

  constructor(opts: ZlibOptions | undefined | null, mode: number) {
    let windowBits = Z_DEFAULT_WINDOWBITS;
    let level = Z_DEFAULT_COMPRESSION;
    let memLevel = Z_DEFAULT_MEMLEVEL;
    let strategy = Z_DEFAULT_STRATEGY;
    let dictionary: unknown = undefined;
    if (opts) {
      // windowBits 0 on the inflate side: use the window size of the stream's header
      if ((opts.windowBits === undefined || opts.windowBits === null || opts.windowBits === 0) && (mode === INFLATE || mode === GUNZIP || mode === UNZIP)) {
        windowBits = 0;
      } else {
        // `{ windowBits: 8 }` is valid for deflate but not gzip
        const min = Z_MIN_WINDOWBITS + (mode === GZIP ? 1 : 0);
        windowBits = checkRangesOrGetDefault(opts.windowBits, "options.windowBits", min, Z_MAX_WINDOWBITS, Z_DEFAULT_WINDOWBITS);
      }
      level = checkRangesOrGetDefault(opts.level, "options.level", Z_MIN_LEVEL, Z_MAX_LEVEL, Z_DEFAULT_COMPRESSION);
      memLevel = checkRangesOrGetDefault(opts.memLevel, "options.memLevel", Z_MIN_MEMLEVEL, Z_MAX_MEMLEVEL, Z_DEFAULT_MEMLEVEL);
      strategy = checkRangesOrGetDefault(opts.strategy, "options.strategy", Z_DEFAULT_STRATEGY, Z_FIXED, Z_DEFAULT_STRATEGY);
      dictionary = opts.dictionary;
      if (dictionary !== undefined && !isArrayBufferView(dictionary)) {
        if (dictionary instanceof ArrayBuffer) {
          dictionary = Buffer.from(dictionary);
        } else {
          throw invalidArgType("options.dictionary", "an instance of Buffer, TypedArray, DataView, or ArrayBuffer", dictionary);
        }
      }
    }
    const writeState = new Uint32Array(2);
    const handle = new ZlibHandle(mode, writeState);
    __tsn2_zlib_init(handle.ctx, windowBits, level, memLevel, strategy, dictionary);
    super(opts, mode, handle, Z_NO_FLUSH, Z_FINISH, Z_FULL_FLUSH);
    this._level = level;
    this._strategy = strategy;
  }

  params(level: number, strategy: number, callback?: () => void): void {
    checkRangesOrGetDefault(level, "level", Z_MIN_LEVEL, Z_MAX_LEVEL);
    checkRangesOrGetDefault(strategy, "strategy", Z_DEFAULT_STRATEGY, Z_FIXED);
    if (this._level !== level || this._strategy !== strategy) {
      // wait for a full flush, then change the parameters
      this.flush(Z_SYNC_FLUSH, () => {
        if (!this._handle) throw codedError("ERR_INTERNAL_ASSERTION", "zlib binding closed");
        this._handle.params(level, strategy);
        if (!this.destroyed) {
          this._level = level;
          this._strategy = strategy;
          if (callback) callback();
        }
      });
    } else {
      process.nextTick(callback as () => void);
    }
  }
}

export class Deflate extends Zlib {
  constructor(opts?: ZlibOptions) {
    super(opts, DEFLATE);
  }
}
export class Inflate extends Zlib {
  constructor(opts?: ZlibOptions) {
    super(opts, INFLATE);
  }
}
export class Gzip extends Zlib {
  constructor(opts?: ZlibOptions) {
    super(opts, GZIP);
  }
}
export class Gunzip extends Zlib {
  constructor(opts?: ZlibOptions) {
    super(opts, GUNZIP);
  }
}
export class DeflateRaw extends Zlib {
  constructor(opts?: ZlibOptions) {
    // a raw deflate stream with windowBits 8 is not supported by zlib: Node uses 9
    if (opts && opts.windowBits === 8) opts.windowBits = 9;
    super(opts, DEFLATERAW);
  }
}
export class InflateRaw extends Zlib {
  constructor(opts?: ZlibOptions) {
    super(opts, INFLATERAW);
  }
}
export class Unzip extends Zlib {
  constructor(opts?: ZlibOptions) {
    super(opts, UNZIP);
  }
}

// ---- brotli streams ----
class Brotli extends ZlibBase {
  constructor(opts: ZlibOptions | undefined | null, mode: number) {
    const params = new Uint32Array(kMaxBrotliParam + 1);
    params.fill(0xffffffff);
    if (opts && opts.params) {
      const p = opts.params;
      for (const origKey of Object.keys(p)) {
        const key = +origKey;
        if (key !== key || key < 0 || key > kMaxBrotliParam || (params[key] | 0) !== -1) {
          throw codedRangeError("ERR_BROTLI_INVALID_PARAM", `${origKey} is not a valid Brotli parameter`);
        }
        const value = p[origKey];
        if (typeof value !== "number" && typeof value !== "boolean") {
          throw invalidArgType("options.params[key]", "number", value);
        }
        params[key] = value as number;
      }
    }
    const writeState = new Uint32Array(2);
    const handle = new ZlibHandle(mode, writeState);
    if (__tsn2_brotli_init(handle.ctx, params) !== 0) {
      throw codedError("ERR_ZLIB_INITIALIZATION_FAILED", "Initialization failed");
    }
    super(opts, mode, handle, BROTLI_OPERATION_PROCESS, BROTLI_OPERATION_FINISH, BROTLI_OPERATION_FLUSH);
  }
}
export class BrotliCompress extends Brotli {
  constructor(opts?: ZlibOptions) {
    super(opts, BROTLI_ENCODE);
  }
}
export class BrotliDecompress extends Brotli {
  constructor(opts?: ZlibOptions) {
    super(opts, BROTLI_DECODE);
  }
}

// ---- zstd streams ----
class Zstd extends ZlibBase {
  constructor(opts: ZlibOptions | undefined | null, mode: number, maxParam: number) {
    const params = new Uint32Array(maxParam + 1);
    params.fill(0xffffffff);
    if (opts && opts.params) {
      const p = opts.params;
      for (const origKey of Object.keys(p)) {
        const key = +origKey;
        if (key !== key || key < 0 || key > maxParam || (params[key] | 0) !== -1) {
          throw codedRangeError("ERR_ZSTD_INVALID_PARAM", `${origKey} is not a valid zstd parameter`);
        }
        const value = p[origKey];
        if (typeof value !== "number" && typeof value !== "boolean") {
          throw invalidArgType("options.params[key]", "number", value);
        }
        params[key] = value as number;
      }
    }
    if (opts && opts.dictionary && isArrayBufferView(opts.dictionary)) __tsn2_unsupported("zlib zstd with the option dictionary");
    const writeState = new Uint32Array(2);
    const handle = new ZlibHandle(mode, writeState);
    const pledged = opts ? opts.pledgedSrcSize : undefined;
    const rc = __tsn2_zlib_zstd_init(handle.ctx, params, typeof pledged === "number" ? pledged : -1);
    if (rc !== 0) throw codedError("ERR_ZLIB_INITIALIZATION_FAILED", rc === 2 ? "Setting parameter failed" : "Initialization failed");
    super(opts, mode, handle, ZSTD_e_continue, ZSTD_e_end, ZSTD_e_flush);
  }
}
export class ZstdCompress extends Zstd {
  constructor(opts?: ZlibOptions) {
    super(opts, ZSTD_COMPRESS, kMaxZstdCParam);
  }
}
export class ZstdDecompress extends Zstd {
  constructor(opts?: ZlibOptions) {
    super(opts, ZSTD_DECOMPRESS, kMaxZstdDParam);
  }
}

// ---- convenience functions ----
type BufferCallback = (err: Error | null, result?: unknown) => void;

function zlibBufferSync(engine: ZlibBase, buffer: unknown): unknown {
  let b: Uint8Array;
  if (typeof buffer === "string") {
    b = Buffer.from(buffer);
  } else if (!isArrayBufferView(buffer)) {
    if (buffer instanceof ArrayBuffer) {
      b = Buffer.from(buffer);
    } else {
      throw invalidArgType("buffer", "string or an instance of Buffer, TypedArray, DataView, or ArrayBuffer", buffer);
    }
  } else {
    b = buffer as Uint8Array;
  }
  const out = processChunkSync(engine, b, engine._finishFlushFlag);
  if (engine._info) return { buffer: out, engine };
  return out;
}

class BufferJob {
  buffers: Buffer[] | null = null;
  nread = 0;
  constructor(public engine: ZlibBase, public cb: BufferCallback) {}
}

function zlibBuffer(engine: ZlibBase, buffer: unknown, callback: unknown): void {
  if (typeof callback !== "function") throw invalidArgType("callback", "function", callback);
  const cb = callback as BufferCallback;
  // streams take Uint8Arrays: other views become a Buffer over the same memory
  if (isArrayBufferView(buffer) && !(buffer instanceof Uint8Array)) {
    const v = buffer as ArrayBufferView;
    buffer = Buffer.from(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength);
  } else if (buffer instanceof ArrayBuffer) {
    buffer = Buffer.from(buffer);
  }
  const job = new BufferJob(engine, cb);
  const onEnd = () => {
    let buf: Buffer;
    if (job.nread === 0) buf = Buffer.alloc(0);
    else {
      const bufs = job.buffers as Buffer[];
      buf = bufs.length === 1 ? bufs[0] : Buffer.concat(bufs, job.nread);
    }
    engine.close();
    if (engine._info) cb(null, { buffer: buf, engine });
    else cb(null, buf);
  };
  engine.on("data", (chunk: Buffer) => {
    if (!job.buffers) job.buffers = [chunk];
    else job.buffers.push(chunk);
    job.nread += chunk.length;
    if (job.nread > engine._maxOutputLength) {
      engine.close();
      engine.removeAllListeners("end");
      cb(bufferTooLarge(engine._maxOutputLength));
    }
  });
  engine.on("error", (err: Error) => {
    engine.removeAllListeners("end");
    cb(err);
  });
  engine.on("end", onEnd);
  engine.end(buffer);
}

function asyncArgs(opts: unknown, callback: unknown): [ZlibOptions | undefined, unknown] {
  if (typeof opts === "function") return [{}, opts];
  return [opts as ZlibOptions | undefined, callback];
}

export function deflate(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new Deflate(o), buffer, cb);
}
export function deflateSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new Deflate(opts), buffer);
}
export function gzip(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new Gzip(o), buffer, cb);
}
export function gzipSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new Gzip(opts), buffer);
}
export function deflateRaw(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new DeflateRaw(o), buffer, cb);
}
export function deflateRawSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new DeflateRaw(opts), buffer);
}
export function unzip(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new Unzip(o), buffer, cb);
}
export function unzipSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new Unzip(opts), buffer);
}
export function inflate(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new Inflate(o), buffer, cb);
}
export function inflateSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new Inflate(opts), buffer);
}
export function gunzip(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new Gunzip(o), buffer, cb);
}
export function gunzipSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new Gunzip(opts), buffer);
}
export function inflateRaw(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new InflateRaw(o), buffer, cb);
}
export function inflateRawSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new InflateRaw(opts), buffer);
}
export function brotliCompress(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new BrotliCompress(o), buffer, cb);
}
export function brotliCompressSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new BrotliCompress(opts), buffer);
}
export function brotliDecompress(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new BrotliDecompress(o), buffer, cb);
}
export function brotliDecompressSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new BrotliDecompress(opts), buffer);
}
export function zstdCompress(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new ZstdCompress(o), buffer, cb);
}
export function zstdCompressSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new ZstdCompress(opts), buffer);
}
export function zstdDecompress(buffer: unknown, opts?: unknown, callback?: unknown): void {
  const [o, cb] = asyncArgs(opts, callback);
  zlibBuffer(new ZstdDecompress(o), buffer, cb);
}
export function zstdDecompressSync(buffer: unknown, opts?: ZlibOptions): any {
  return zlibBufferSync(new ZstdDecompress(opts), buffer);
}

export function createDeflate(options?: ZlibOptions): Deflate {
  return new Deflate(options);
}
export function createInflate(options?: ZlibOptions): Inflate {
  return new Inflate(options);
}
export function createDeflateRaw(options?: ZlibOptions): DeflateRaw {
  return new DeflateRaw(options);
}
export function createInflateRaw(options?: ZlibOptions): InflateRaw {
  return new InflateRaw(options);
}
export function createGzip(options?: ZlibOptions): Gzip {
  return new Gzip(options);
}
export function createGunzip(options?: ZlibOptions): Gunzip {
  return new Gunzip(options);
}
export function createUnzip(options?: ZlibOptions): Unzip {
  return new Unzip(options);
}
export function createBrotliCompress(options?: ZlibOptions): BrotliCompress {
  return new BrotliCompress(options);
}
export function createBrotliDecompress(options?: ZlibOptions): BrotliDecompress {
  return new BrotliDecompress(options);
}
export function createZstdCompress(options?: ZlibOptions): ZstdCompress {
  return new ZstdCompress(options);
}
export function createZstdDecompress(options?: ZlibOptions): ZstdDecompress {
  return new ZstdDecompress(options);
}

// crc32(data[, value]): data is a string (its UTF-8 bytes) or a view
export function crc32(data: unknown, value: unknown = 0): number {
  let d: unknown = data;
  if (typeof data === "string") d = Buffer.from(data);
  else if (!isArrayBufferView(data)) throw invalidArgType("data", "string or an instance of Buffer, TypedArray, or DataView", data);
  if (typeof value !== "number") throw invalidArgType("value", "number", value);
  if (!(Number.isInteger(value) && value >= 0 && value <= 4294967295)) {
    if (!Number.isInteger(value)) throw outOfRange("value", "an integer", value);
    throw outOfRange("value", ">= 0 && <= 4294967295", value);
  }
  return __tsn2_zlib_crc32(d, value);
}

// the CommonJS shape: the functions and classes in Node's order, then the legacy constants (non-enumerable; Node leaves
// out the BROTLI_ ones)
const zlib: Record<string, unknown> = {
  crc32, Deflate, Inflate, Gzip, Gunzip, DeflateRaw, InflateRaw, Unzip, BrotliCompress, BrotliDecompress, ZstdCompress,
  ZstdDecompress, deflate, deflateSync, gzip, gzipSync, deflateRaw, deflateRawSync, unzip, unzipSync, inflate, inflateSync,
  gunzip, gunzipSync, inflateRaw, inflateRawSync, brotliCompress, brotliCompressSync, brotliDecompress, brotliDecompressSync,
  zstdCompress, zstdCompressSync, zstdDecompress, zstdDecompressSync, createDeflate, createInflate, createDeflateRaw,
  createInflateRaw, createGzip, createGunzip, createUnzip, createBrotliCompress, createBrotliDecompress, createZstdCompress,
  createZstdDecompress, constants, codes,
};
for (const k of Object.keys(constants)) {
  if (k.startsWith("BROTLI")) continue;
  Object.defineProperty(zlib, k, { enumerable: false, value: (constants as Record<string, number>)[k], writable: false });
}
export default zlib;
