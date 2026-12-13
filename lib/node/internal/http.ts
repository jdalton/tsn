// Node's HTTP server side, ported from Node v24.21.0: lib/_http_common.js, lib/_http_incoming.js, lib/_http_outgoing.js,
// lib/_http_server.js and the utcDate cache of lib/internal/http.js (https://github.com/nodejs/node/tree/v24.21.0, MIT
// license, Copyright Joyent, Inc. and other Node contributors). Parsing is llhttp (rt/third_party/llhttp, the copy Node
// v24.21.0 vendors) behind a thin binding (rt/tsn2_http.h, after Node's src/node_http_parser.cc); the HTTPParser
// class below is that binding's JavaScript-facing surface.
//
// Porting rules as in lib/classes/stream.ts: logic, functions and state correspond one-to-one to the original, constructs
// tsn cannot compile are minimally rewritten and marked `// tsn:`. Throughout:
//   - tsn: symbol-keyed fields (`this[kOutHeaders]`, `msg[kSocket]`, `parser[kOnHeadersComplete]`) are plain fields.
//   - tsn: async_hooks, diagnostics_channel, perf_hooks and trace events are dropped; `debug()` is dropped.
//   - tsn: functions bound with `fn.bind(undefined, a, b)` are closures; `fn.call(socket, …)` / `this` in the socket
//     handlers is an explicit first parameter.
//   - The HTTP client side (_http_agent.js, _http_client.js) is the last section of this file.
//   - tsn: http.Server is the class `http_Server` here (exported as Server by http.ts); http.Agent likewise `http_Agent`.
//   - v2: copied from v1's lib/classes/http.ts; Node's typeof argument handling (write / end / writeHead / Server) is back
//     in the methods instead of v1's per-shape forms.
import { UnrefTimer } from "./unref_timer.ts";
import { EventEmitter } from "../events.ts";
import { codedError, codedTypeError, codedRangeError } from "./errors.ts";
import { URL } from "../url.ts";
import { Readable, ReadableState, Stream, Writable, __eos, __getDefaultHighWaterMark } from "./streams.ts";
import type { StreamCallback, WritableState } from "./streams.ts";
import { FdHandle, Server as NetServer, Socket, isIP } from "./net.ts";
import { Buffer } from "../buffer.ts";

type Listener = (...args: any[]) => void;
type SecureContext = unknown;
type PeerCertificate = unknown;
declare function __tsn2_wall_now_ms(): number;
declare function __tsn2_bytes_copy(dst: unknown, dstStart: number, src: unknown, srcStart: number, srcEnd: number): number;
declare function __tsn2_hp_new(
  type: number,
  cb: (kind: number, packed?: number, headers?: string[], urlOrStatus?: string, statusCode?: number) => number,
  maxHeaderSize: number,
  lenient: number,
): number;
declare function __tsn2_hp_close(h: number): void;
declare function __tsn2_hp_execute(h: number, data: Uint8Array): number[];
declare function __tsn2_hp_execute_len(h: number, data: Uint8Array, len: number): number;
declare function __tsn2_hp_finish(h: number): number[];
declare function __tsn2_hp_finish_num(h: number): number;
declare function __tsn2_hp_msg_start(h: number): number;
declare function __tsn2_hp_clear_msg_start(h: number): void;
declare function __tsn2_hp_headers_done(h: number): boolean;
declare function __tsn2_hp_error(h: number): string[];
declare function __tsn2_hp_headers(h: number): string[];
declare function __tsn2_hp_have_flushed(h: number): boolean;
declare function __tsn2_hp_url(h: number): string;
declare function __tsn2_hp_status_message(h: number): string;
declare function __tsn2_hp_info(h: number): number[];
declare function __tsn2_hp_set_result(h: number, r: number): void;
declare function __tsn2_hp_pause(h: number, on: boolean): void;
declare function __tsn2_hp_body_len(h: number): number;
declare function __tsn2_hp_body_into(h: number, b: Uint8Array): number;
declare function __tsn2_hp_current_len(h: number): number;
declare function __tsn2_hp_current_into(h: number, b: Uint8Array): number;
declare function __tsn2_hp_method_name(m: number): string;
declare function __tsn2_hp_send(
  fd: number,
  header: string,
  body: string | Uint8Array,
  encCode: number,
  chunked: boolean,
  hasBody: boolean,
  trailer: string,
): number;
declare function __tsn2_hp_unsent_len(): number;
declare function __tsn2_hp_take_unsent(b: Uint8Array): number;
declare function __tsn2_unsupported(what: string): never;

export interface IncomingHttpHeaders {
  [name: string]: string | string[] | undefined;
}
export interface OutgoingHttpHeaders {
  [name: string]: number | string | string[] | undefined;
}
type HeaderValue = number | string | string[];

// ---------------------------------------------------------------------------------------------------------------
// internal/errors (the http codes; messages identical to Node's)
// ---------------------------------------------------------------------------------------------------------------

function ERR_HTTP_HEADERS_SENT(arg: string): Error {
  return codedError("ERR_HTTP_HEADERS_SENT", `Cannot ${arg} headers after they are sent to the client`);
}
function ERR_HTTP_INVALID_HEADER_VALUE(value: string, name: string): TypeError {
  return codedTypeError("ERR_HTTP_INVALID_HEADER_VALUE", `Invalid value "${value}" for header "${name}"`);
}
function ERR_INVALID_CHAR(name: string, field?: string): TypeError {
  let msg = `Invalid character in ${name}`;
  if (field !== undefined) {
    msg += ` ["${field}"]`;
  }
  return codedTypeError("ERR_INVALID_CHAR", msg);
}
function ERR_INVALID_HTTP_TOKEN(name: string, value: string): TypeError {
  return codedTypeError("ERR_INVALID_HTTP_TOKEN", `${name} must be a valid HTTP token ["${value}"]`);
}
function ERR_HTTP_INVALID_STATUS_CODE(code: number): RangeError {
  return codedRangeError("ERR_HTTP_INVALID_STATUS_CODE", `Invalid status code: ${code}`);
}
function ERR_HTTP_SOCKET_ASSIGNED(): Error {
  return codedError("ERR_HTTP_SOCKET_ASSIGNED", "ServerResponse has an already assigned socket");
}
function ERR_HTTP_SOCKET_ENCODING(): Error {
  return codedError("ERR_HTTP_SOCKET_ENCODING", "Changing the socket encoding is not allowed per RFC7230 Section 3.");
}
function ERR_HTTP_REQUEST_TIMEOUT(): Error {
  return codedError("ERR_HTTP_REQUEST_TIMEOUT", "Request timeout");
}
function ERR_HTTP_TRAILER_INVALID(): Error {
  return codedError("ERR_HTTP_TRAILER_INVALID", "Trailers are invalid with this transfer encoding");
}
function ERR_HTTP_BODY_NOT_ALLOWED(): Error {
  return codedError("ERR_HTTP_BODY_NOT_ALLOWED", "Adding content for this request method or response status is not allowed.");
}
function ERR_HTTP_CONTENT_LENGTH_MISMATCH(actual: number, expected: number): Error {
  return codedError("ERR_HTTP_CONTENT_LENGTH_MISMATCH", `Response body's content-length of ${actual} byte(s) does not match the content-length of ${expected} byte(s) set in header`);
}
function ERR_STREAM_WRITE_AFTER_END(): Error {
  return codedError("ERR_STREAM_WRITE_AFTER_END", "write after end");
}
function ERR_STREAM_DESTROYED(m: string): Error {
  return codedError("ERR_STREAM_DESTROYED", `Cannot call ${m} after a stream was destroyed`);
}
function ERR_STREAM_ALREADY_FINISHED(m: string): Error {
  return codedError("ERR_STREAM_ALREADY_FINISHED", `Cannot call ${m} after a stream was finished`);
}
function ERR_STREAM_CANNOT_PIPE(): Error {
  return codedError("ERR_STREAM_CANNOT_PIPE", "Cannot pipe, not readable");
}
function ERR_STREAM_NULL_VALUES(): TypeError {
  return codedTypeError("ERR_STREAM_NULL_VALUES", "May not write null values to stream");
}
function ERR_METHOD_NOT_IMPLEMENTED(m: string): Error {
  return codedError("ERR_METHOD_NOT_IMPLEMENTED", `The ${m} method is not implemented`);
}

// ConnResetException('aborted'): message "aborted", code ECONNRESET
export class ConnResetException extends Error {
  code: string = "ECONNRESET";
  constructor(msg: string) {
    super(msg);
  }
}

// The parse error the binding's Execute builds (message "Parse Error: <reason>" after prepareError)
export class HTTPParserError extends Error {
  code: string;
  reason: string;
  bytesParsed: number;
  rawPacket: Buffer | null = null;
  constructor(code: string, reason: string, bytesParsed: number) {
    super("Parse Error");
    this.code = code;
    this.reason = reason;
    this.bytesParsed = bytesParsed;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// internal/http.js
// ---------------------------------------------------------------------------------------------------------------

let utcCache: string | undefined = undefined;
let utcDateLineCache: string = "";
let utcCacheUntil = 0;

// Node caches the Date header for the rest of the current second (an unref'd timer clears it); an expiry time does
// the same without a timer per second
function utcDate(): string {
  const now = __tsn2_wall_now_ms();
  if (!utcCache || now >= utcCacheUntil) {
    const d = new Date(now);
    utcCache = d.toUTCString();
    utcDateLineCache = "Date: " + utcCache + "\r\n";
    utcCacheUntil = now - d.getMilliseconds() + 1000;
  }
  return utcCache;
}

function utcDateLine(): string {
  const now = __tsn2_wall_now_ms();
  if (!utcCache || now >= utcCacheUntil) {
    const d = new Date(now);
    utcCache = d.toUTCString();
    utcDateLineCache = "Date: " + utcCache + "\r\n";
    utcCacheUntil = now - d.getMilliseconds() + 1000;
  }
  return utcDateLineCache;
}

// ---------------------------------------------------------------------------------------------------------------
// The HTTPParser binding (Node's src/node_http_parser.cc as seen from JavaScript)
// ---------------------------------------------------------------------------------------------------------------

const kOnMessageBegin = 0;
const kOnHeaders = 1;
const kOnHeadersComplete = 2;
const kOnBody = 3;
const kOnMessageComplete = 4;

// llhttp's method table (http.METHODS order is the sorted one; allMethods is by method number)
const allMethods: string[] = [];
for (let i = 0; i <= 46; i++) allMethods.push(__tsn2_hp_method_name(i));

export class HTTPParser {
  static REQUEST: number = 1;
  static RESPONSE: number = 2;
  static kLenientNone: number = 0;
  static kLenientAll: number = 1023;

  __h: number = -1;
  // the JavaScript-side fields (cleanParser)
  _headers: string[] = [];
  _url: string = "";
  socket: Socket | null = null;
  incoming: IncomingMessage | null = null;
  outgoing: OutgoingMessage | null = null;
  maxHeaderPairs: number = MAX_HEADER_PAIRS;
  _consumed: boolean = false;
  onIncoming: ((req: IncomingMessage, shouldKeepAlive: boolean, hasHost: boolean, hasExpect: boolean) => number) | null = null;
  joinDuplicateHeaders: boolean | null = null;

  initialize(type: number, maxHeaderSize: number, lenient: number): void {
    if (this.__h >= 0) __tsn2_hp_close(this.__h);
    this.__type = type;
    this.__h = __tsn2_hp_new(
      type,
      (kind: number, packed?: number, headers?: string[], urlOrStatus?: string, statusCode?: number) =>
        this.__callback(kind, packed, headers, urlOrStatus, statusCode),
      maxHeaderSize,
      lenient,
    );
  }

  // the binding calling back into JavaScript
  __callback(kind: number, packed?: number, headers?: string[], urlOrStatus?: string, statusCode?: number): number {
    const h = this.__h;
    if (kind === kOnHeadersComplete) {
      const pk = packed as number;
      const isRequest = this.__type === HTTPParser.REQUEST;
      return parserOnHeadersComplete(
        this,
        pk & 15,
        (pk >> 4) & 15,
        headers,
        isRequest ? ((pk >> 8) & 255) : undefined,
        isRequest ? urlOrStatus : undefined,
        isRequest ? undefined : statusCode,
        isRequest ? undefined : urlOrStatus,
        (pk & (1 << 16)) !== 0,
        (pk & (1 << 17)) !== 0,
        (pk & (1 << 18)) !== 0,
        (pk & (1 << 19)) !== 0,
      );
    } else if (kind === kOnBody) {
      const body = Buffer.allocUnsafe(__tsn2_hp_body_len(h));
      __tsn2_hp_body_into(h, body);
      parserOnBody(this, body);
    } else if (kind === kOnMessageComplete) {
      parserOnMessageComplete(this);
    } else if (kind === kOnHeaders) {
      parserOnHeaders(this, __tsn2_hp_headers(h), __tsn2_hp_url(h));
    }
    return 0;
  }

  __type: number = 1;

  // execute(buffer): bytes parsed, or the parse error
  execute(data: Buffer): number | HTTPParserError {
    return this.executeLen(data, data.length);
  }

  executeLen(data: Buffer, len: number): number | HTTPParserError {
    const r = __tsn2_hp_execute_len(this.__h, data, len);
    if (r < 0) {
      const e = __tsn2_hp_error(this.__h);
      return new HTTPParserError(e[0], e[1], -1 - r);
    }
    return r;
  }

  // finish(): undefined, or the parse error
  finish(): HTTPParserError | null {
    const r = __tsn2_hp_finish_num(this.__h);
    if (r < 0) {
      const e = __tsn2_hp_error(this.__h);
      return new HTTPParserError(e[0], e[1], 0);
    }
    return null;
  }

  getCurrentBuffer(): Buffer {
    const b = Buffer.allocUnsafe(__tsn2_hp_current_len(this.__h));
    __tsn2_hp_current_into(this.__h, b);
    return b;
  }

  pause(): void {
    __tsn2_hp_pause(this.__h, true);
  }

  resume(): void {
    __tsn2_hp_pause(this.__h, false);
  }

  remove(): void {
    if (this.__h >= 0) __tsn2_hp_clear_msg_start(this.__h);
  }

  close(): void {
    if (this.__h >= 0) __tsn2_hp_close(this.__h);
    this.__h = -1;
  }

  free(): void {}
}

// ---------------------------------------------------------------------------------------------------------------
// lib/_http_common.js
// ---------------------------------------------------------------------------------------------------------------

const MAX_HEADER_PAIRS = 2000;

// tsn: the original's parserOnHeaders etc. are installed as parser[kOnX] and called with `this` = parser
function parserOnHeaders(parser: HTTPParser, headers: string[], url: string): void {
  // Once we exceeded headers limit - stop collecting them
  const capacity = parser.maxHeaderPairs - parser._headers.length;
  if (parser.maxHeaderPairs <= 0 || capacity >= headers.length) {
    for (const h of headers) parser._headers.push(h);
  } else if (capacity > 0) {
    for (const h of headers.slice(0, capacity)) parser._headers.push(h);
  }
  parser._url += url;
}

const HTTP_VERSION_1_1 = "1.1";

function parserOnHeadersComplete(parser: HTTPParser, versionMajor: number, versionMinor: number, headers: string[] | undefined, method: number | undefined,
                                 url: string | undefined, statusCode: number | undefined, statusMessage: string | undefined, upgrade: boolean,
                                 shouldKeepAlive: boolean, hasHost: boolean, hasExpect: boolean): number {
  const socket = parser.socket;

  if (headers === undefined) {
    headers = parser._headers;
    parser._headers = [];
  }

  if (url === undefined) {
    url = parser._url;
    parser._url = "";
  }

  // Parser is also used by http client
  // tsn: socket.server[kIncomingMessage] (a custom IncomingMessage class option) is not supported
  const incoming = parser.incoming = new IncomingMessage(socket);
  incoming.httpVersionMajor = versionMajor;
  incoming.httpVersionMinor = versionMinor;
  incoming.httpVersion = versionMajor === 1 && versionMinor === 1 ?
    HTTP_VERSION_1_1 :
    `${versionMajor}.${versionMinor}`;
  const server = socket !== null ? (socket.server as http_Server | null) : null;
  incoming.joinDuplicateHeaders = (server !== null && server.joinDuplicateHeaders === true) ||
                                  parser.joinDuplicateHeaders === true;
  incoming.url = url;
  incoming.upgrade = upgrade;

  let n = headers.length;

  // If parser.maxHeaderPairs <= 0 assume that there's no limit.
  if (parser.maxHeaderPairs > 0 && n > parser.maxHeaderPairs)
    n = parser.maxHeaderPairs;

  incoming._addHeaderLines(headers, n);

  if (typeof method === "number") {
    // server only
    incoming.method = allMethods[method];
  } else {
    // client only
    incoming.statusCode = statusCode ?? null;
    incoming.statusMessage = statusMessage ?? null;
  }

  return (parser.onIncoming as (req: IncomingMessage, shouldKeepAlive: boolean, hasHost: boolean, hasExpect: boolean) => number)(
    incoming,
    shouldKeepAlive,
    hasHost,
    hasExpect,
  );
}

function parserOnBody(parser: HTTPParser, b: Buffer): void {
  const stream = parser.incoming;

  // If the stream has already been removed, then drop it.
  if (stream === null || stream.__kSkipPendingData)
    return;

  // Pretend this was the result of a stream._read call.
  if (!stream._dumped) {
    const ret = stream.push(b);
    if (!ret)
      readStop(parser.socket);
  }
}

function parserOnMessageComplete(parser: HTTPParser): void {
  const stream = parser.incoming;

  if (stream !== null && !stream.__kSkipPendingData) {
    stream.complete = true;
    // Emit any trailing headers.
    const headers = parser._headers;
    if (headers.length) {
      stream._addHeaderLines(headers, headers.length);
      parser._headers = [];
      parser._url = "";
    }

    // For emit end event
    stream.push(null);
  }

  // Force to read the next incoming message
  readStart(parser.socket);
}

// tsn: the original keeps freed parsers in a FreeList of 1000 (parsers.alloc / parsers.free); here each connection gets a
//      new parser and freeing closes it
function newParser(): HTTPParser {
  const parser = new HTTPParser();

  cleanParser(parser);

  return parser;
}

function freeParser(parser: HTTPParser | null, req: IncomingMessage | null, socket: Socket | null): void {
  if (parser) {
    parser.remove();
    cleanParser(parser);
    parser.close();
  }
  if (socket) {
    socket.parser = null;
    if (socket._handle !== null) {
      socket._handle.__httpConsume = null;
      socket._handle.__httpOnData = null;
    }
  }
}

const tokenRegExp = /^[\^_`a-zA-Z\-0-9!#$%&'*+.|~]+$/;
const validTokenChars = new Uint8Array([
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 0-15
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 16-31
  0, 1, 0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, // 32-47 (!"#$%&'()*+,-./)
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, // 48-63 (0-9:;<=>?)
  0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, // 64-79 (@A-O)
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, // 80-95 (P-Z[\]^_)
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, // 96-111 (`a-o)
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, // 112-127 (p-z{|}~)
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 128-143
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 144-159
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 160-175
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 176-191
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 192-207
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 208-223
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 224-239
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,  // 240-255
]);

/**
 * Verifies that the given val is a valid HTTP token
 * per the rules defined in RFC 7230
 * See https://tools.ietf.org/html/rfc7230#section-3.2.6
 */
export function _checkIsHttpToken(val: string): boolean {
  const len = val.length;
  if (len === 0) return false;
  for (let i = 0; i < len; i++) {
    const c = val.charCodeAt(i);
    if (c > 255 || !validTokenChars[c]) {
      return false;
    }
  }
  return true;
}

/**
 * True if val contains an invalid header value character.
 * By default uses strict validation per RFC 7230.
 * When lenient=true, uses relaxed validation per Fetch spec.
 */
export function _checkInvalidHeaderChar(val: string, lenient: boolean = false): boolean {
  const len = val.length;
  if (lenient) {
    for (let i = 0; i < len; i++) {
      const c = val.charCodeAt(i);
      if (c > 0xff || c === 0x00 || c === 0x0a || c === 0x0d) return true;
    }
    return false;
  }
  for (let i = 0; i < len; i++) {
    const c = val.charCodeAt(i);
    if ((c < 0x20 && c !== 0x09) || c === 0x7f || c > 0xff) return true;
  }
  return false;
}

const chunkExpression = /(?:^|\W)chunked(?:$|\W)/i;
const continueExpression = /(?:^|\W)100-continue(?:$|\W)/i;

function cleanParser(parser: HTTPParser): void {
  parser._headers = [];
  parser._url = "";
  parser.socket = null;
  parser.incoming = null;
  parser.outgoing = null;
  parser.maxHeaderPairs = MAX_HEADER_PAIRS;
  parser._consumed = false;
  parser.onIncoming = null;
  parser.joinDuplicateHeaders = null;
}

function prepareError(err: HTTPParserError, parser: HTTPParser, rawPacket: Buffer | undefined): void {
  err.rawPacket = rawPacket || parser.getCurrentBuffer();
  if (typeof err.reason === "string")
    err.message = `Parse Error: ${err.reason}`;
}

// tsn: --insecure-http-parser (isLenient's process option) is not supported: lenient only through the server options
function calculateLenientFlags(httpValidation: string | undefined, insecureHTTPParserOption: boolean | undefined): number {
  if (httpValidation === "strict") {
    return HTTPParser.kLenientNone | 0;
  } else if (httpValidation === "relaxed") {
    return 1 | 0; // kLenientHeaderValueRelaxed — tsn: llhttp's lenient-headers flag
  } else if (httpValidation === "insecure") {
    return HTTPParser.kLenientAll | 0;
  }
  const lenient = insecureHTTPParserOption === undefined ?
    false : insecureHTTPParserOption;
  return lenient ? HTTPParser.kLenientAll | 0 : HTTPParser.kLenientNone | 0;
}

// ---------------------------------------------------------------------------------------------------------------
// lib/_http_incoming.js
// ---------------------------------------------------------------------------------------------------------------

function readStart(socket: Socket | null): void {
  if (socket && !socket._paused && socket.readable && socket.readableFlowing !== true)
    socket.resume();
}

function readStop(socket: Socket | null): void {
  if (socket)
    socket.pause();
}

const kDefaultHwm = __getDefaultHighWaterMark(false);

/* Abstract base class for ServerRequest and ClientResponse. */
export class IncomingMessage extends Readable {
  declare socket: Socket | null;
  declare httpVersionMajor: number | null;
  declare httpVersionMinor: number | null;
  declare httpVersion: string | null;
  declare complete: boolean;
  declare __kHeaders: IncomingHttpHeaders | null;
  declare __kHeadersCount: number;
  declare rawHeaders: string[];
  declare __kTrailers: IncomingHttpHeaders | null;
  declare __kTrailersCount: number;
  declare rawTrailers: string[];
  declare joinDuplicateHeaders: boolean;
  declare aborted: boolean;
  declare upgrade: boolean | null;
  declare url: string;
  declare method: string | null;
  declare statusCode: number | null;
  declare statusMessage: string | null;
  declare client: Socket | null;
  declare _consuming: boolean;
  declare _dumped: boolean;
  // _http_common's kSkipPendingData
  __kSkipPendingData: boolean = false;
  // the client's request (set by parserOnIncomingClient)
  req: ClientRequest | null = null;
  __kHeadersDistinct: Record<string, string[]> | null = null;
  __kTrailersDistinct: Record<string, string[]> | null = null;

  constructor(socket: Socket | null) {
    // tsn: the original's `streamOptions = { highWaterMark: socket.readableHighWaterMark }` passed to Readable.call
    const hwm = socket !== null ? socket.readableHighWaterMark : kDefaultHwm;
    super(hwm === kDefaultHwm ? undefined : { highWaterMark: hwm });

    (this._readableState as ReadableState).readingMore = true;

    this.socket = socket;

    this.httpVersionMajor = null;
    this.httpVersionMinor = null;
    this.httpVersion = null;
    this.complete = false;
    this.__kHeaders = null;
    this.__kHeadersCount = 0;
    this.rawHeaders = [];
    this.__kTrailers = null;
    this.__kTrailersCount = 0;
    this.rawTrailers = [];
    this.joinDuplicateHeaders = false;
    this.aborted = false;

    this.upgrade = null;

    this.url = "";
    this.method = null;

    this.statusCode = null;
    this.statusMessage = null;
    this.client = socket;

    this._consuming = false;
    this._dumped = false;
    // tsn: the AbortController / signal parts (kAbortController …) are not ported
  }

  get connection(): Socket | null {
    return this.socket;
  }
  set connection(val: Socket | null) {
    this.socket = val;
  }

  get headers(): IncomingHttpHeaders {
    if (!this.__kHeaders) {
      this.__kHeaders = {};

      const src = this.rawHeaders;
      const dst = this.__kHeaders;

      for (let n = 0; n < this.__kHeadersCount; n += 2) {
        this._addHeaderLine(src[n + 0], src[n + 1], dst);
      }
    }
    return this.__kHeaders;
  }
  set headers(val: IncomingHttpHeaders) {
    this.__kHeaders = val;
  }

  get headersDistinct(): Record<string, string[]> {
    if (!this.__kHeadersDistinct) {
      this.__kHeadersDistinct = {};

      const src = this.rawHeaders;
      const dst = this.__kHeadersDistinct;

      for (let n = 0; n < this.__kHeadersCount; n += 2) {
        this._addHeaderLineDistinct(src[n + 0], src[n + 1], dst);
      }
    }
    return this.__kHeadersDistinct;
  }

  // tsn: @types/node types trailers as NodeJS.Dict<string>; the values are given in that representation (a repeated
  //      Set-Cookie trailer, an array in Node, is joined with ", ")
  get trailers(): Record<string, string | undefined> {
    const t = this.__trailers();
    const out: Record<string, string | undefined> = {};
    for (const k of Object.keys(t)) {
      const v = t[k];
      out[k] = Array.isArray(v) ? v.join(", ") : v;
    }
    return out;
  }
  set trailers(val: Record<string, string | undefined>) {
    const t: IncomingHttpHeaders = {};
    for (const k of Object.keys(val)) t[k] = val[k];
    this.__kTrailers = t;
  }

  __trailers(): IncomingHttpHeaders {
    if (!this.__kTrailers) {
      this.__kTrailers = {};

      const src = this.rawTrailers;
      const dst = this.__kTrailers;

      for (let n = 0; n < this.__kTrailersCount; n += 2) {
        this._addHeaderLine(src[n + 0], src[n + 1], dst);
      }
    }
    return this.__kTrailers;
  }

  get trailersDistinct(): Record<string, string[]> {
    if (!this.__kTrailersDistinct) {
      this.__kTrailersDistinct = {};

      const src = this.rawTrailers;
      const dst = this.__kTrailersDistinct;

      for (let n = 0; n < this.__kTrailersCount; n += 2) {
        this._addHeaderLineDistinct(src[n + 0], src[n + 1], dst);
      }
    }
    return this.__kTrailersDistinct;
  }

  setTimeout(msecs: number, callback?: () => void): IncomingMessage {
    if (callback)
      this.on("timeout", (...a: unknown[]) => callback());
    (this.socket as Socket).setTimeout(msecs);
    return this;
  }

  _read(n: number): void {
    if (!this._consuming) {
      (this._readableState as ReadableState).readingMore = false;
      this._consuming = true;
    }

    // We actually do almost nothing here, because the parserOnBody
    // function fills up our internal buffer directly.  However, we
    // do need to unpause the underlying socket so that it flows.
    if (this.socket !== null && this.socket.readable)
      readStart(this.socket);
  }

  // It's possible that the socket will be destroyed, and removed from
  // any messages, before ever calling this.  In that case, just skip
  // it, since something else is destroying this connection anyway.
  _destroy(err: Error | null, cb: StreamCallback): void {
    if (!this.readableEnded || !this.complete) {
      this.aborted = true;
      this.emit("aborted");
    }

    // If aborted and the underlying socket is not already destroyed,
    // destroy it.
    // We have to check if the socket is already destroyed because finished
    // does not call the callback when this method is invoked from `_http_client`
    // in `test/parallel/test-http-client-spurious-aborted.js`
    const socket = this.socket;
    if (socket && !socket.destroyed && this.aborted) {
      socket.destroy(err);
      let cleanup: () => void = () => {};
      cleanup = __eos(socket, undefined, (e?: Error | null) => {
        if ((e as ConnResetException | null | undefined)?.code === "ERR_STREAM_PREMATURE_CLOSE") {
          e = null;
        }
        cleanup();
        process.nextTick(onError, this, e || err, cb);
      });
    } else {
      process.nextTick(onError, this, err, cb);
    }
  }

  _addHeaderLines(headers: string[], n: number): void {
    if (headers?.length) {
      let dest: IncomingHttpHeaders | null;
      if (this.complete) {
        this.rawTrailers = headers;
        this.__kTrailersCount = n;
        dest = this.__kTrailers;
      } else {
        this.rawHeaders = headers;
        this.__kHeadersCount = n;
        dest = this.__kHeaders;
      }

      if (dest) {
        for (let i = 0; i < n; i += 2) {
          this._addHeaderLine(headers[i], headers[i + 1], dest);
        }
      }
    }
  }

  // Add the given (field, value) pair to the message
  //
  // Per RFC2616, section 4.2 it is acceptable to join multiple instances of the
  // same header with a ', ' if the header in question supports specification of
  // multiple values this way. The one exception to this is the Cookie header,
  // which has multiple values joined with a '; ' instead. If a header's values
  // cannot be joined in either of these ways, we declare the first instance the
  // winner and drop the second. Extended header fields (those beginning with
  // 'x-') are always joined.
  _addHeaderLine(field: string, value: string, dest: IncomingHttpHeaders): void {
    field = matchKnownFields(field, false);
    const flag = field.charCodeAt(0);
    if (flag === 0 || flag === 2) {
      field = field.slice(1);
      // Make a delimited list
      const cur = dest[field];
      if (typeof cur === "string") {
        dest[field] = cur + (flag === 0 ? ", " : "; ") + value;
      } else {
        dest[field] = value;
      }
    } else if (flag === 1) {
      // Array header -- only Set-Cookie at the moment
      const cur = dest["set-cookie"];
      if (cur !== undefined) {
        (cur as string[]).push(value);
      } else {
        dest["set-cookie"] = [value];
      }
    } else if (this.joinDuplicateHeaders) {
      // RFC 9110 https://www.rfc-editor.org/rfc/rfc9110#section-5.2
      // https://github.com/nodejs/node/issues/45699
      // allow authorization multiple fields
      // Make a delimited list
      const cur = dest[field];
      if (cur === undefined) {
        dest[field] = value;
      } else {
        dest[field] = (cur as string) + ", " + value;
      }
    } else if (dest[field] === undefined) {
      // Drop duplicates
      dest[field] = value;
    }
  }

  _addHeaderLineDistinct(field: string, value: string, dest: Record<string, string[]>): void {
    field = field.toLowerCase();
    const cur = dest[field];
    if (!cur) {
      dest[field] = [value];
    } else {
      cur.push(value);
    }
  }

  _dumpAndCloseReadable(): void {
    this._dumped = true;
    const rs = this._readableState as ReadableState;
    rs.ended = true;
    rs.endEmitted = true;
    rs.destroyed = true;
    rs.closed = true;
    rs.closeEmitted = true;
  }

  // Call this instead of resume() if we want to just
  // dump all the data to /dev/null
  _dump(): void {
    if (!this._dumped) {
      this._dumped = true;
      // If there is buffered data, it may trigger 'data' events.
      // Remove 'data' event listeners explicitly.
      this.removeAllListeners("data");
      this.resume();
    }
  }

  // tsn: hooks the ported stream code asks (see Stream in lib/classes/stream.ts)
  __eosReqAborted(): boolean { return false; }
  __hasAborted(): boolean { return true; }
  __isServerRequest(): boolean { return true; }
}

// This function is used to help avoid the lowercasing of a field name if it
// matches a 'traditional cased' version of a field name. It then returns the
// lowercased name to both avoid calling toLowerCase() a second time and to
// indicate whether the field was a 'no duplicates' field. If a field is not a
// 'no duplicates' field, a `0` byte is prepended as a flag. The one exception
// to this is the Set-Cookie header which is indicated by a `1` byte flag, since
// it is an 'array' field and thus is treated differently in _addHeaderLines().
// TODO: perhaps http_parser could be returning both raw and lowercased versions
// of known header names to avoid us having to call toLowerCase() for those
// headers.
function matchKnownFields(field: string, lowercased: boolean): string {
  switch (field.length) {
    case 3:
      if (field === "Age" || field === "age") return "age";
      break;
    case 4:
      if (field === "Host" || field === "host") return "host";
      if (field === "From" || field === "from") return "from";
      if (field === "ETag" || field === "etag") return "etag";
      if (field === "Date" || field === "date") return "\u0000date";
      if (field === "Vary" || field === "vary") return "\u0000vary";
      break;
    case 6:
      if (field === "Server" || field === "server") return "server";
      if (field === "Cookie" || field === "cookie") return "\u0002cookie";
      if (field === "Origin" || field === "origin") return "\u0000origin";
      if (field === "Expect" || field === "expect") return "\u0000expect";
      if (field === "Accept" || field === "accept") return "\u0000accept";
      break;
    case 7:
      if (field === "Referer" || field === "referer") return "referer";
      if (field === "Expires" || field === "expires") return "expires";
      if (field === "Upgrade" || field === "upgrade") return "\u0000upgrade";
      break;
    case 8:
      if (field === "Location" || field === "location")
        return "location";
      if (field === "If-Match" || field === "if-match")
        return "\u0000if-match";
      break;
    case 10:
      if (field === "User-Agent" || field === "user-agent")
        return "user-agent";
      if (field === "Set-Cookie" || field === "set-cookie")
        return "\u0001";
      if (field === "Connection" || field === "connection")
        return "\u0000connection";
      break;
    case 11:
      if (field === "Retry-After" || field === "retry-after")
        return "retry-after";
      break;
    case 12:
      if (field === "Content-Type" || field === "content-type")
        return "content-type";
      if (field === "Max-Forwards" || field === "max-forwards")
        return "max-forwards";
      break;
    case 13:
      if (field === "Authorization" || field === "authorization")
        return "authorization";
      if (field === "Last-Modified" || field === "last-modified")
        return "last-modified";
      if (field === "Cache-Control" || field === "cache-control")
        return "\u0000cache-control";
      if (field === "If-None-Match" || field === "if-none-match")
        return "\u0000if-none-match";
      break;
    case 14:
      if (field === "Content-Length" || field === "content-length")
        return "content-length";
      break;
    case 15:
      if (field === "Accept-Encoding" || field === "accept-encoding")
        return "\u0000accept-encoding";
      if (field === "Accept-Language" || field === "accept-language")
        return "\u0000accept-language";
      if (field === "X-Forwarded-For" || field === "x-forwarded-for")
        return "\u0000x-forwarded-for";
      break;
    case 16:
      if (field === "Content-Encoding" || field === "content-encoding")
        return "\u0000content-encoding";
      if (field === "X-Forwarded-Host" || field === "x-forwarded-host")
        return "\u0000x-forwarded-host";
      break;
    case 17:
      if (field === "If-Modified-Since" || field === "if-modified-since")
        return "if-modified-since";
      if (field === "Transfer-Encoding" || field === "transfer-encoding")
        return "\u0000transfer-encoding";
      if (field === "X-Forwarded-Proto" || field === "x-forwarded-proto")
        return "\u0000x-forwarded-proto";
      break;
    case 19:
      if (field === "Proxy-Authorization" || field === "proxy-authorization")
        return "proxy-authorization";
      if (field === "If-Unmodified-Since" || field === "if-unmodified-since")
        return "if-unmodified-since";
      break;
  }
  if (lowercased) {
    return "\u0000" + field;
  }
  return matchKnownFields(field.toLowerCase(), true);
}

function onError(self: IncomingMessage, error: Error | null | undefined, cb: StreamCallback): void {
  // This is to keep backward compatible behavior.
  // An error is emitted only if there are listeners attached to the event.
  if (self.listenerCount("error") === 0) {
    cb();
  } else {
    cb(error);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// lib/_http_outgoing.js
// ---------------------------------------------------------------------------------------------------------------

// one entry of this[kOutHeaders]: [name, value]
class OutHeader {
  name: string;
  value: HeaderValue;
  constructor(name: string, value: HeaderValue) {
    this.name = name;
    this.value = value;
  }
}

// one entry of outputData: { data, encoding, callback }
class OutputData {
  data: string | Uint8Array | null;
  encoding: string | null;
  callback: StreamCallback | null;
  constructor(data: string | Uint8Array, encoding: string | null, callback: StreamCallback | null) {
    this.data = data;
    this.encoding = encoding;
    this.callback = callback;
  }
}

// one buffered chunk of kChunkedBuffer (the original keeps chunk, encoding, callback flat in one array)
class ChunkedEntry {
  chunk: string | Uint8Array;
  encoding: string | null;
  callback: StreamCallback | null;
  constructor(chunk: string | Uint8Array, encoding: string | null, callback: StreamCallback | null) {
    this.chunk = chunk;
    this.encoding = encoding;
    this.callback = callback;
  }
}

// _storeHeader's `state` object
class HeaderState {
  connection: boolean = false;
  contLen: boolean = false;
  te: boolean = false;
  date: boolean = false;
  expect: boolean = false;
  trailer: boolean = false;
  header: string;
  constructor(firstLine: string) {
    this.header = firstLine;
  }
  reset(firstLine: string): void {
    this.connection = false;
    this.contLen = false;
    this.te = false;
    this.date = false;
    this.expect = false;
    this.trailer = false;
    this.header = firstLine;
  }
}

const sharedHeaderState = new HeaderState("");
let sharedHeaderStateInUse = false;
const nopPendingData = (_delta: number): void => {};

const RE_CONN_CLOSE = /(?:^|\W)close(?:$|\W)/i;

function isCookieField(s: string): boolean {
  return s.length === 6 && s.toLowerCase() === "cookie";
}

function isContentDispositionField(s: string): boolean {
  return s.length === 19 && s.toLowerCase() === "content-disposition";
}

const crlf_buf = Buffer.from("\r\n");

function chunkByteLength(chunk: string | Uint8Array, encoding: string | null): number {
  return typeof chunk === "string" ? Buffer.byteLength(chunk, (encoding ?? "utf8") as BufferEncoding) : chunk.byteLength;
}

export class OutgoingMessage extends Stream {
  // Queue that holds all currently pending data, until the response will be
  // assigned to the socket (until it will its turn in the HTTP pipeline).
  declare outputData: OutputData[];

  // `outputSize` is an approximate measure of how much data is queued on this
  // response. `_onPendingData` will be invoked to update similar global
  // per-connection counter. That counter will be used to pause/unpause the
  // TCP socket and HTTP Parser and thus handle the backpressure.
  declare outputSize: number;

  declare writable: boolean;
  declare __destroyed: boolean;

  declare _last: boolean;
  declare chunkedEncoding: boolean;
  declare shouldKeepAlive: boolean;
  declare maxRequestsOnConnectionReached: boolean;
  declare _defaultKeepAlive: boolean;
  declare useChunkedEncodingByDefault: boolean;
  declare sendDate: boolean;
  declare _removedConnection: boolean;
  declare _removedContLen: boolean;
  declare _removedTE: boolean;

  declare strictContentLength: boolean;
  declare __kBytesWritten: number;
  declare _contentLength: number | null;
  declare _hasBody: boolean;
  declare _trailer: string;
  declare __kNeedDrain: boolean;

  declare finished: boolean;
  declare _headerSent: boolean;
  declare __kCorked: number;
  declare __kChunkedBuffer: ChunkedEntry[] | null;
  declare __kChunkedLength: number;
  declare _closed: boolean;

  declare __kSocket: Socket | null;
  declare _header: string | null;
  declare __kOutHeaders: Map<string, OutHeader> | null;

  declare _keepAliveTimeout: number;
  _maxRequestsPerSocket: number = 0;

  declare _onPendingData: (delta: number) => void;

  declare __kErrored: Error | null;
  declare __kWritableFinished: boolean;
  declare __kEndCallbacks: StreamCallback[] | null;
  declare __kFlushError: Error | null;
  declare __kHighWaterMark: number;
  declare __kRejectNonStandardBodyWrites: boolean;
  __kUniqueHeaders: Set<string> | null = null;
  __srvConnState: ConnState | null = null;
  // ServerResponse's statusCode (read by _storeHeader)
  statusCode: number = 200;

  constructor(options?: { highWaterMark?: number; rejectNonStandardBodyWrites?: boolean }) {
    super();

    this.outputData = [];
    this.outputSize = 0;

    this.writable = true;
    this.__destroyed = false;

    this._last = false;
    this.chunkedEncoding = false;
    this.shouldKeepAlive = true;
    this.maxRequestsOnConnectionReached = false;
    this._defaultKeepAlive = true;
    this.useChunkedEncodingByDefault = true;
    this.sendDate = false;
    this._removedConnection = false;
    this._removedContLen = false;
    this._removedTE = false;

    this.strictContentLength = false;
    this.__kBytesWritten = 0;
    this._contentLength = null;
    this._hasBody = true;
    this._trailer = "";
    this.__kNeedDrain = false;

    this.finished = false;
    this._headerSent = false;
    this.__kCorked = 0;
    this.__kChunkedBuffer = null;
    this.__kChunkedLength = 0;
    this._closed = false;

    this.__kSocket = null;
    this._header = null;
    this.__kOutHeaders = null;

    this._keepAliveTimeout = 0;

    this._onPendingData = nopPendingData;

    this.__kErrored = null;
    this.__kWritableFinished = false;
    this.__kEndCallbacks = null;
    this.__kFlushError = null;
    this.__kHighWaterMark = options !== undefined && options.highWaterMark !== undefined ? options.highWaterMark : kDefaultHwm;
    this.__kRejectNonStandardBodyWrites = options !== undefined && options.rejectNonStandardBodyWrites !== undefined ? options.rejectNonStandardBodyWrites : false;
  }

  __materializeSrvFinish(): void {
    const st = this.__srvConnState;
    if (st !== null) {
      this.__srvConnState = null;
      const self = this as unknown as ServerResponse;
      super.on("finish", () => resOnFinish(self.req, self, st.socket, st, st.server));
    }
  }

  prependListener(type: string | symbol, listener: Listener): this {
    if (type === "finish") this.__materializeSrvFinish();
    return super.prependListener(type, listener);
  }

  prependOnceListener(type: string | symbol, listener: Listener): this {
    if (type === "finish") this.__materializeSrvFinish();
    return super.prependOnceListener(type, listener);
  }

  listeners(type: string | symbol): Listener[] {
    if (type === "finish") this.__materializeSrvFinish();
    return super.listeners(type);
  }

  rawListeners(type: string | symbol): Listener[] {
    if (type === "finish") this.__materializeSrvFinish();
    return super.rawListeners(type);
  }

  listenerCount(type: string | symbol, listener?: Listener): number {
    if (type === "finish") this.__materializeSrvFinish();
    return super.listenerCount(type, listener);
  }

  removeAllListeners(...args: (string | symbol | undefined)[]): this {
    if (args.length === 0 || args[0] === "finish") this.__materializeSrvFinish();
    return super.removeAllListeners(...args);
  }

  // tsn: `destroyed` is a plain field in the original; Stream declares it as an accessor
  get destroyed(): boolean { return this.__destroyed; }
  set destroyed(v: boolean) { this.__destroyed = v; }

  _isLenientHeaderValidation(): boolean {
    // tsn: the httpValidation / insecureHTTPParser options are looked up on the server only
    const server = this.__kSocket !== null ? (this.__kSocket.server as http_Server | null) : null;
    const serverHttpValidation = server?.httpValidation;
    if (serverHttpValidation !== undefined) {
      return serverHttpValidation !== "strict";
    }
    const serverOption = server?.insecureHTTPParser;
    if (typeof serverOption === "boolean") {
      return serverOption;
    }
    return false;
  }

  get errored(): Error | null {
    return this.__kErrored;
  }

  get closed(): boolean {
    return this._closed;
  }

  get writableFinished(): boolean {
    return this.__kWritableFinished;
  }

  get writableObjectMode(): boolean {
    return false;
  }

  get writableLength(): number {
    return this.outputSize + this.__kChunkedLength + (this.__kSocket ? this.__kSocket.writableLength : 0);
  }

  get writableHighWaterMark(): number {
    return this.__kSocket ? this.__kSocket.writableHighWaterMark : this.__kHighWaterMark;
  }

  get writableCorked(): number {
    return this.__kCorked;
  }

  get connection(): Socket | null {
    return this.__kSocket;
  }
  set connection(val: Socket | null) {
    this.socket = val;
  }

  get socket(): Socket | null {
    return this.__kSocket;
  }
  set socket(val: Socket | null) {
    for (let n = 0; n < this.__kCorked; n++) {
      val?.cork();
      this.__kSocket?.uncork();
    }
    this.__kSocket = val;
  }

  cork(): void {
    this.__kCorked++;
    if (this.__kSocket) {
      this.__kSocket.cork();
    }
  }

  uncork(): void {
    this.__kCorked--;
    if (this.__kSocket) {
      this.__kSocket.uncork();
    }

    const buf = this.__kChunkedBuffer;
    if (this.__kCorked || buf === null || buf.length === 0) {
      return;
    }

    const len = this.__kChunkedLength;

    let callbacks: StreamCallback[] | undefined;
    this._send(len.toString(16), "latin1", null);
    this._send(crlf_buf, null, null);
    for (const e of buf) {
      this._send(e.chunk, e.encoding, null);
      if (e.callback) {
        callbacks ??= [];
        callbacks.push(e.callback);
      }
    }
    const cbs = callbacks;
    this._send(crlf_buf, null, cbs !== undefined && cbs.length ? (err?: Error | null) => {
      for (const callback of cbs) {
        callback(err);
      }
    } : null);

    buf.length = 0;
    this.__kChunkedLength = 0;

    if (this.__kNeedDrain && this.writableLength === 0) {
      this.__kNeedDrain = false;
      this.emit("drain");
    }
  }

  setTimeout(msecs: number, callback?: () => void): OutgoingMessage {
    if (callback) {
      this.on("timeout", (...a: unknown[]) => callback());
    }

    if (!this.__kSocket) {
      this.once("socket", (...a: unknown[]) => {
        (a[0] as Socket).setTimeout(msecs);
      });
    } else {
      this.__kSocket.setTimeout(msecs);
    }
    return this;
  }

  // It's possible that the socket will be destroyed, and removed from
  // any messages, before ever calling this.  In that case, just skip
  // it, since something else is destroying this connection anyway.
  destroy(error?: Error | null): OutgoingMessage {
    if (this.__destroyed) {
      return this;
    }
    this.__destroyed = true;

    this.__kErrored = error ?? null;

    if (this.__kSocket) {
      this.__kSocket.destroy(error);
    } else {
      process.nextTick(emitDestroyNT, this);
    }

    return this;
  }

  // This abstract either writing directly to the socket or buffering it.
  _send(data: string | Uint8Array, encoding: string | null, callback: StreamCallback | null, byteLength?: number): boolean {
    // This is a shameful hack to get the headers and first body chunk onto
    // the same packet. Future versions of Node are going to take care of
    // this at a lower level and in a more general way.
    if (!this._headerSent && this._header !== null) {
      // `this._header` can be null if OutgoingMessage is used without a proper Socket
      // See: /test/parallel/test-http-outgoing-message-inheritance.js
      if (typeof data === "string" &&
          (encoding === "utf8" || encoding === "latin1" || !encoding)) {
        data = this._header + data;
      } else {
        const header = this._header;
        this.outputData.unshift(new OutputData(header, "latin1", null));
        this.outputSize += header.length;
        this._onPendingData(header.length);
      }
      this._headerSent = true;
    }
    return this._writeRaw(data, encoding, callback, byteLength);
  }

  _writeRaw(data: string | Uint8Array, encoding: string | null, callback: StreamCallback | null, size?: number): boolean {
    const conn = this.__kSocket;
    if (conn?.destroyed) {
      // The socket was destroyed. If we're still trying to write to it,
      // then we haven't gotten the 'close' event yet.
      return false;
    }

    // tsn: the original's `typeof encoding === 'function'` shuffle does not occur (callers pass the three arguments)

    if (conn && conn._httpMessage === this && conn.writable) {
      // There might be pending data in the this.output buffer.
      if (this.outputData.length) {
        this._flushOutput(conn);
      }
      // Directly write to socket.
      return callback !== null ? conn.write(data, encoding, callback) : conn.write(data, encoding);
    }
    // Buffer, as long as we're not destroyed.
    this.outputData.push(new OutputData(data, encoding, callback));
    this.outputSize += data.length;
    this._onPendingData(data.length);
    return this.outputSize < this.__kHighWaterMark;
  }

  // tsn: the original _storeHeader(firstLine, headers) takes headers as this[kOutHeaders], an array of pairs, a flat
  //      array or a plain object; here the first and the flat array (writeHead(…, ['Connection', 'close'])) are
  //      `outHeaders` / `flat`, a plain object is `obj`
  _storeHeader(firstLine: string, outHeaders: Map<string, OutHeader> | null, flat: string[] | null, obj: OutgoingHttpHeaders | null): void {
    // firstLine in the case of request is: 'GET /index.html HTTP/1.1\r\n'
    // in the case of response it is: 'HTTP/1.1 200 OK\r\n'
    let state: HeaderState;
    let borrowed = false;
    if (!sharedHeaderStateInUse) {
      sharedHeaderState.reset(firstLine);
      state = sharedHeaderState;
      sharedHeaderStateInUse = true;
      borrowed = true;
    } else {
      state = new HeaderState(firstLine);
    }
    try {
      const lenient = this._isLenientHeaderValidation();

      if (outHeaders !== null) {
        for (const entry of outHeaders.values()) {
          processHeader(this, state, entry.name, entry.value, false, lenient);
        }
      } else if (flat !== null) {
        if (flat.length % 2 !== 0) {
          throw codedTypeError("ERR_INVALID_ARG_VALUE", `The argument 'headers' is invalid. Received [ ${flat.map((s) => "'" + s + "'").join(", ")} ]`);
        }

        for (let n = 0; n < flat.length; n += 2) {
          processHeader(this, state, flat[n + 0], flat[n + 1], true, lenient);
        }
      } else if (obj !== null) {
        const keys = Object.keys(obj);
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i];
          const v = obj[key];
          if (v === undefined) {
            processHeader(this, state, key, undefined, true, lenient);
          } else {
            processHeader(this, state, key, v, true, lenient);
          }
        }
      }

      let header = state.header;

      // Date header
      if (this.sendDate && !state.date) {
        header += utcDateLine();
      }

      if (this.chunkedEncoding && (this.statusCode === 204 ||
                                   this.statusCode === 304)) {
        this.chunkedEncoding = false;
        this.shouldKeepAlive = false;
      }

      // keep-alive logic
      if (this._removedConnection) {
        this._last = !this.shouldKeepAlive;
      } else if (!state.connection) {
        // tsn: `this.agent` is ClientRequest's (__hasAgent)
        const shouldSendKeepAlive = this.shouldKeepAlive &&
            (state.contLen || this.useChunkedEncodingByDefault || this.__hasAgent());
        if (shouldSendKeepAlive && this.maxRequestsOnConnectionReached) {
          header += "Connection: close\r\n";
        } else if (shouldSendKeepAlive) {
          header += "Connection: keep-alive\r\n";
          if (this._keepAliveTimeout && this._defaultKeepAlive) {
            const timeoutSeconds = Math.floor(this._keepAliveTimeout / 1000);
            let max = "";
            if (~~this._maxRequestsPerSocket > 0) {
              max = `, max=${this._maxRequestsPerSocket}`;
            }
            header += `Keep-Alive: timeout=${timeoutSeconds}${max}\r\n`;
          }
        } else {
          this._last = true;
          header += "Connection: close\r\n";
        }
      }

      if (!state.contLen && !state.te) {
        if (!this._hasBody) {
          this.chunkedEncoding = false;
        } else if (!this.useChunkedEncodingByDefault) {
          this._last = true;
        } else if (!state.trailer &&
                   !this._removedContLen &&
                   typeof this._contentLength === "number") {
          header += "Content-Length: " + this._contentLength + "\r\n";
        } else if (!this._removedTE) {
          header += "Transfer-Encoding: chunked\r\n";
          this.chunkedEncoding = true;
        } else {
          this._last = true;
        }
      }

      if (this.chunkedEncoding !== true && state.trailer) {
        throw ERR_HTTP_TRAILER_INVALID();
      }

      this._header = header + "\r\n";
      this._headerSent = false;

      const sendExpect = state.expect;
      if (borrowed) {
        sharedHeaderStateInUse = false;
        borrowed = false;
      }
      if (sendExpect) this._send("", null, null);
    } finally {
      if (borrowed) sharedHeaderStateInUse = false;
    }
  }

  setHeader(name: string, value: number | string): OutgoingMessage {
    return this.__setHeader(name, value);
  }
  setHeader__arr(name: string, value: string[]): OutgoingMessage {
    return this.__setHeader(name, value.slice());
  }

  __setHeader(name: string, value: HeaderValue | undefined): OutgoingMessage {
    if (this._header) {
      throw ERR_HTTP_HEADERS_SENT("set");
    }
    validateHeaderName(name, undefined);
    if (value === undefined) {
      throw ERR_HTTP_INVALID_HEADER_VALUE("undefined", name);
    }
    if (checkInvalidHeaderValue(value, this._isLenientHeaderValidation())) {
      throw ERR_INVALID_CHAR("header content", name);
    }

    let headers = this.__kOutHeaders;
    if (headers === null)
      this.__kOutHeaders = headers = new Map<string, OutHeader>();

    headers.set(name.toLowerCase(), new OutHeader(name, value));
    return this;
  }

  appendHeader(name: string, value: string): OutgoingMessage {
    return this.__appendHeader(name, value);
  }
  appendHeader__arr(name: string, value: string[]): OutgoingMessage {
    return this.__appendHeader(name, value.slice());
  }

  __appendHeader(name: string, value: string | string[]): OutgoingMessage {
    if (this._header) {
      throw ERR_HTTP_HEADERS_SENT("append");
    }
    validateHeaderName(name, undefined);
    if (checkInvalidHeaderValue(value, this._isLenientHeaderValidation())) {
      throw ERR_INVALID_CHAR("header content", name);
    }

    const field = name.toLowerCase();
    const headers = this.__kOutHeaders;
    const existing = headers !== null ? headers.get(field) : undefined;
    if (headers === null || !existing) {
      return this.__setHeader(name, value);
    }

    // Prepare the field for appending, if required
    if (!Array.isArray(existing.value)) {
      existing.value = [String(existing.value)];
    }

    const existingValues = existing.value as string[];
    if (Array.isArray(value)) {
      for (let i = 0, length = value.length; i < length; i++) {
        existingValues.push(value[i]);
      }
    } else {
      existingValues.push(value);
    }

    return this;
  }

  getHeader(name: string): HeaderValue | undefined {
    const headers = this.__kOutHeaders;
    if (headers === null)
      return undefined;

    const entry = headers.get(name.toLowerCase());
    return entry?.value;
  }

  // Returns an array of the names of the current outgoing headers.
  getHeaderNames(): string[] {
    return this.__kOutHeaders !== null ? Array.from(this.__kOutHeaders.keys()) : [];
  }

  // Returns an array of the names of the current outgoing raw headers.
  getRawHeaderNames(): string[] {
    const headersMap = this.__kOutHeaders;
    if (headersMap === null) return [];

    const headers: string[] = [];
    for (const v of headersMap.values()) headers.push(v.name);
    return headers;
  }

  // Returns a shallow copy of the current outgoing headers.
  getHeaders(): OutgoingHttpHeaders {
    const headers = this.__kOutHeaders;
    const ret: OutgoingHttpHeaders = {};
    if (headers) {
      for (const [key, entry] of headers) {
        ret[key] = entry.value;
      }
    }
    return ret;
  }

  hasHeader(name: string): boolean {
    return this.__kOutHeaders !== null &&
      this.__kOutHeaders.has(name.toLowerCase());
  }

  removeHeader(name: string): void {
    if (this._header) {
      throw ERR_HTTP_HEADERS_SENT("remove");
    }

    const key = name.toLowerCase();

    switch (key) {
      case "connection":
        this._removedConnection = true;
        break;
      case "content-length":
        this._removedContLen = true;
        break;
      case "transfer-encoding":
        this._removedTE = true;
        break;
      case "date":
        this.sendDate = false;
        break;
    }

    if (this.__kOutHeaders !== null) {
      this.__kOutHeaders.delete(key);
    }
  }

  _implicitHeader(): void {
    throw ERR_METHOD_NOT_IMPLEMENTED("_implicitHeader()");
  }

  get headersSent(): boolean {
    return !!this._header;
  }

  get writableEnded(): boolean {
    return this.finished;
  }

  get writableNeedDrain(): boolean {
    return !this.__destroyed && !this.finished && this.__kNeedDrain;
  }

  write(chunk: string | Uint8Array, encoding?: unknown, callback?: StreamCallback): boolean {
    if (typeof encoding === "function") {
      callback = encoding as StreamCallback;
      encoding = null;
    }
    const ret = write_(this, chunk, (encoding as string | null | undefined) ?? null, callback ?? null, false);
    if (!ret)
      this.__kNeedDrain = true;
    return ret;
  }

  addTrailers(headers: Record<string, string | string[]>): void {
    this._trailer = "";
    const keys = Object.keys(headers);
    for (let i = 0, l = keys.length; i < l; i++) {
      const field = keys[i];
      const value = headers[field];
      validateHeaderName(field, "Trailer name");

      const lenient = this._isLenientHeaderValidation();
      // Check if the field must be sent several times
      if (
        Array.isArray(value) && value.length > 1 &&
        (!this.__kUniqueHeaders || !this.__kUniqueHeaders.has(field.toLowerCase()))
      ) {
        for (let j = 0, l2 = value.length; j < l2; j++) {
          if (_checkInvalidHeaderChar(value[j], lenient)) {
            throw ERR_INVALID_CHAR("trailer content", field);
          }
          this._trailer += field + ": " + value[j] + "\r\n";
        }
      } else {
        const v = Array.isArray(value) ? value.join("; ") : value;

        if (_checkInvalidHeaderChar(v, lenient)) {
          throw ERR_INVALID_CHAR("trailer content", field);
        }
        this._trailer += field + ": " + v + "\r\n";
      }
    }
  }

  end(chunk?: unknown, encoding?: unknown, callback?: StreamCallback): this {
    if (typeof chunk === "function") {
      callback = chunk as StreamCallback;
      chunk = null;
      encoding = null;
    } else if (typeof encoding === "function") {
      callback = encoding as StreamCallback;
      encoding = null;
    }
    OutgoingMessage_end(this, (chunk as string | Uint8Array | null | undefined) ?? null, (encoding as string | null | undefined) ?? null, callback ?? null);
    return this;
  }

  // This function is called once all user data are flushed to the socket.
  // Note that it has a chance that the socket is not drained.
  _finish(): void {
    if (this._eventsCount > 0) this.emit("prefinish");
  }

  // This logic is probably a bit confusing. Let me explain a bit:
  //
  // In both HTTP servers and clients it is possible to queue up several
  // outgoing messages. This is easiest to imagine in the case of a client.
  // Take the following situation:
  //
  //    req1 = client.request('GET', '/');
  //    req2 = client.request('POST', '/');
  //
  // When the user does
  //
  //   req2.write('hello world\n');
  //
  // it's possible that the first request has not been completely flushed to
  // the socket yet. Thus the outgoing messages need to be prepared to queue
  // up data internally before sending it on further to the socket's queue.
  //
  // This function, _flush(), is called by both the Server and Client
  // to attempt to flush any pending messages out to the socket.
  _flush(): void {
    const socket = this.__kSocket;

    if (socket?.writable) {
      // There might be remaining data in this.output; write it out
      const ret = this._flushOutput(socket);

      if (this.finished) {
        // This is a queue to the server or client to bring in the next this.
        this._finish();
      } else if (this.__kNeedDrain && ret !== false) {
        this.__kNeedDrain = false;
        this.emit("drain");
      }
    }
  }

  _flushOutput(socket: Socket): boolean | undefined {
    const outputLength = this.outputData.length;
    if (outputLength <= 0)
      return undefined;

    const outputData = this.outputData;
    socket.cork();
    let ret: boolean | undefined;
    // Retain for(;;) loop for performance reasons
    // Refs: https://github.com/nodejs/node/pull/30958
    for (let i = 0; i < outputLength; i++) {
      const { data, encoding, callback } = outputData[i];
      // Avoid any potential ref to Buffer in new generation from old generation
      outputData[i].data = null;
      ret = callback !== null ? socket.write(data, encoding, callback) : socket.write(data, encoding);
    }
    socket.uncork();

    this.outputData = [];
    this._onPendingData(-this.outputSize);
    this.outputSize = 0;

    return ret;
  }

  flushHeaders(): void {
    if (!this._header) {
      this._implicitHeader();
    }

    // Force-flush the headers.
    this._send("", null, null);
  }

  pipe<T extends Stream>(dest: T, options?: { end?: boolean }): T {
    // OutgoingMessage should be write-only. Piping from it is disabled.
    this.emit("error", ERR_STREAM_CANNOT_PIPE());
    return dest;
  }

  // ClientRequest's `this.agent` as _storeHeader tests it
  __hasAgent(): boolean { return false; }

  // tsn: hooks the ported stream code asks (Stream in lib/classes/stream.ts): OutgoingMessage is a legacy writable
  __hasWrite(): boolean { return true; }
  __writableProp(): boolean | null { return this.writable; }
  __closedProp(): boolean | null { return this._closed; }
  __write(chunk: unknown): boolean { return this.write(chunk as string | Uint8Array); }
}

function emitDestroyNT(self: OutgoingMessage): void {
  if (!self._closed) {
    self._closed = true;
    self.emit("close");
  }
}

function processHeader(self: OutgoingMessage, state: HeaderState, key: string, value: HeaderValue | undefined, validate: boolean, lenient: boolean): void {
  if (validate)
    validateHeaderName(key, undefined);

  // If key is content-disposition and there is content-length
  // encode the value in latin1
  // https://www.rfc-editor.org/rfc/rfc6266#section-4.3
  // Refs: https://github.com/nodejs/node/pull/46528
  if (isContentDispositionField(key) && self._contentLength) {
    // tsn: the original turns the value into a latin1 Buffer, concatenated into the header string below (same text)
    if (Array.isArray(value)) {
      value = value.map((v) => Buffer.from(v, "latin1").toString("latin1"));
    } else if (value !== undefined) {
      value = Buffer.from(String(value), "latin1").toString("latin1");
    }
  }

  if (Array.isArray(value)) {
    if (
      (value.length < 2 || !isCookieField(key)) &&
      (!self.__kUniqueHeaders || !self.__kUniqueHeaders.has(key.toLowerCase()))
    ) {
      // Retain for(;;) loop for performance reasons
      // Refs: https://github.com/nodejs/node/pull/30958
      for (let i = 0; i < value.length; i++)
        storeHeader(self, state, key, value[i], validate, lenient);
      return;
    }
    value = value.join("; ");
  }
  storeHeader(self, state, key, value, validate, lenient);
}

function storeHeader(self: OutgoingMessage, state: HeaderState, key: string, value: number | string | undefined, validate: boolean, lenient: boolean): void {
  const sVal = typeof value === "string" ? value : value === undefined ? undefined : String(value);
  if (validate)
    validateHeaderValue(key, sVal, lenient);
  state.header += key + ": " + (sVal as string) + "\r\n";
  matchHeader(self, state, key, sVal as string);
}

function matchHeader(self: OutgoingMessage, state: HeaderState, field: string, value: string): void {
  const flen = field.length;
  if (flen < 4 || flen > 17)
    return;
  if (flen === 12 && (field === "content-type" || field === "Content-Type")) return;
  if (flen === 13 && (field === "cache-control" || field === "Cache-Control")) return;
  if (flen === 14 && (field === "content-length" || field === "Content-Length")) {
    state.contLen = true;
    self._contentLength = +value;
    self._removedContLen = false;
    return;
  }
  if (flen === 10 && (field === "connection" || field === "Connection")) {
    state.connection = true;
    self._removedConnection = false;
    if (value === "close" || (value !== "keep-alive" && RE_CONN_CLOSE.test(value)))
      self._last = true;
    else
      self.shouldKeepAlive = true;
    return;
  }
  if (flen === 17 && (field === "transfer-encoding" || field === "Transfer-Encoding")) {
    state.te = true;
    self._removedTE = false;
    if (value === "chunked" || chunkExpression.test(value))
      self.chunkedEncoding = true;
    return;
  }
  if (flen === 4 && (field === "date" || field === "Date")) {
    state.date = true;
    return;
  }
  field = field.toLowerCase();
  switch (field) {
    case "connection":
      state.connection = true;
      self._removedConnection = false;
      if (RE_CONN_CLOSE.test(value))
        self._last = true;
      else
        self.shouldKeepAlive = true;
      break;
    case "transfer-encoding":
      state.te = true;
      self._removedTE = false;
      if (chunkExpression.test(value))
        self.chunkedEncoding = true;
      break;
    case "content-length":
      state.contLen = true;
      self._contentLength = +value;
      self._removedContLen = false;
      break;
    case "date":
      state.date = true;
      break;
    case "expect":
      state.expect = true;
      break;
    case "trailer":
      state.trailer = true;
      break;
    case "keep-alive":
      self._defaultKeepAlive = false;
      break;
  }
}

export function validateHeaderName(name: string, label: string | undefined): void {
  if (typeof name !== "string" || !name || !_checkIsHttpToken(name)) {
    throw ERR_INVALID_HTTP_TOKEN(label || "Header name", name);
  }
}

export function validateHeaderValue(name: string, value: number | string | undefined, lenient: boolean = false): void {
  if (value === undefined) {
    throw ERR_HTTP_INVALID_HEADER_VALUE("undefined", name);
  }
  if (_checkInvalidHeaderChar(String(value), lenient)) {
    throw ERR_INVALID_CHAR("header content", name);
  }
}

// checkInvalidHeaderChar on a header value that may be a number or an array (the regex test stringifies it)
function checkInvalidHeaderValue(value: HeaderValue, lenient: boolean): boolean {
  return _checkInvalidHeaderChar(Array.isArray(value) ? value.join(",") : String(value), lenient);
}

function onOutgoingError(msg: OutgoingMessage, err: Error, callback: StreamCallback): void {
  if (msg.destroyed) {
    return;
  }

  process.nextTick(emitErrorNt, msg, err, callback);
}

function emitErrorNt(msg: OutgoingMessage, err: Error, callback: StreamCallback): void {
  callback(err);
  if (!msg.destroyed) {
    msg.emit("error", err);
  }
}

function strictContentLength(msg: OutgoingMessage): boolean {
  return (
    msg.strictContentLength &&
    msg._contentLength != null &&
    msg._hasBody &&
    !msg._removedContLen &&
    !msg.chunkedEncoding &&
    !msg.hasHeader("transfer-encoding")
  );
}

const nop = (err?: Error | null): void => {};

function write_(msg: OutgoingMessage, chunk: string | Uint8Array | null, encoding: string | null, callback: StreamCallback | null, fromEnd: boolean): boolean {
  const cb: StreamCallback = callback ?? nop;

  if (chunk === null) {
    throw ERR_STREAM_NULL_VALUES();
  }

  let err: Error | undefined;
  if (msg.finished) {
    err = ERR_STREAM_WRITE_AFTER_END();
  } else if (msg.destroyed) {
    err = ERR_STREAM_DESTROYED("write");
  }

  if (err) {
    if (!msg.destroyed) {
      onOutgoingError(msg, err, cb);
    } else {
      process.nextTick(cb, err);
    }
    return false;
  }

  let len: number | undefined;

  if (msg.strictContentLength) {
    len ??= chunkByteLength(chunk, encoding);

    if (
      strictContentLength(msg) &&
      (fromEnd ? msg.__kBytesWritten + len !== msg._contentLength : msg.__kBytesWritten + len > (msg._contentLength as number))
    ) {
      throw ERR_HTTP_CONTENT_LENGTH_MISMATCH(len + msg.__kBytesWritten, msg._contentLength as number);
    }

    msg.__kBytesWritten += len;
  }

  if (!msg._header) {
    if (fromEnd) {
      len ??= chunkByteLength(chunk, encoding);
      msg._contentLength = len;
    }
    msg._implicitHeader();
  }

  if (!msg._hasBody) {
    if (msg.__kRejectNonStandardBodyWrites) {
      throw ERR_HTTP_BODY_NOT_ALLOWED();
    } else {
      process.nextTick(cb);
      return true;
    }
  }

  const socket = msg.socket;
  if (!fromEnd && socket && !socket.writableCorked) {
    socket.cork();
    process.nextTick(connectionCorkNT, socket);
  }

  let ret: boolean;
  if (msg.chunkedEncoding && chunk.length !== 0) {
    len ??= chunkByteLength(chunk, encoding);
    if (msg.__kCorked && msg._headerSent) {
      (msg.__kChunkedBuffer ??= []).push(new ChunkedEntry(chunk, encoding, callback));
      msg.__kChunkedLength += len;
      ret = msg.__kChunkedLength < msg.__kHighWaterMark;
    } else {
      msg._send(len.toString(16), "latin1", null);
      msg._send(crlf_buf, null, null);
      msg._send(chunk, encoding, null, len);
      ret = msg._send(crlf_buf, null, callback);
    }
  } else {
    ret = msg._send(chunk, encoding, callback, len);
  }

  return ret;
}

function maybePrepareFinalChunk(msg: OutgoingMessage, chunk: string | Uint8Array, encoding: string | null): boolean {
  if (msg.destroyed || msg.strictContentLength)
    return false;

  if (!msg._header) {
    msg._contentLength = chunkByteLength(chunk, encoding);
    msg._implicitHeader();
  }

  return !!msg._header && msg._hasBody && !msg.chunkedEncoding;
}

function connectionCorkNT(conn: Socket): void {
  conn.uncork();
}

function flushEndCallbacks(msg: OutgoingMessage, err: Error | null): void {
  const callbacks = msg.__kEndCallbacks;
  if (callbacks === null)
    return;
  msg.__kEndCallbacks = null;
  for (let i = 0; i < callbacks.length; i++)
    callbacks[i](err);
}

function getEndCallbackError(msg: OutgoingMessage): Error {
  return msg.__kErrored ??
    msg.__kSocket?.errored ??
    ERR_STREAM_DESTROYED("end");
}

function queueEndCallback(msg: OutgoingMessage, callback: StreamCallback): void {
  if (msg.__kWritableFinished) {
    callback(ERR_STREAM_ALREADY_FINISHED("end"));
    return;
  }
  if (msg.__kFlushError !== null) {
    process.nextTick(callback, msg.__kFlushError);
    return;
  }
  msg.__kEndCallbacks ??= [];
  msg.__kEndCallbacks.push(callback);
}

function onFinish(outmsg: OutgoingMessage, err?: Error | null): void {
  if (err ||
      outmsg.__kErrored ||
      outmsg.__kSocket?.errored ||
      outmsg.__kSocket?._hadError) {
    outmsg.__kFlushError = err ?? getEndCallbackError(outmsg);
    flushEndCallbacks(outmsg, outmsg.__kFlushError);
    return;
  }

  outmsg.__kWritableFinished = true;
  flushEndCallbacks(outmsg, null);
  const srvState = outmsg.__srvConnState;
  if (srvState !== null) {
    outmsg.__srvConnState = null;
    resOnFinish((outmsg as ServerResponse).req, outmsg as ServerResponse, srvState.socket, srvState, srvState.server);
  }
  if (outmsg._eventsCount > 0) {
    outmsg.emit("finish");
  }
}

function fastSendEncCode(encoding: string | null): number {
  if (encoding === null || encoding === "utf8" || encoding === "utf-8") return 0;
  if (encoding === "latin1" || encoding === "binary" || encoding === "ascii") return 1;
  if (encoding === "base64") return 2;
  if (encoding === "hex") return 3;
  if (encoding === "utf16le" || encoding === "utf-16le" || encoding === "ucs2" || encoding === "ucs-2") return 4;
  if (encoding === "base64url") return 5;
  const lc = encoding.toLowerCase();
  if (lc === "utf8" || lc === "utf-8") return 0;
  if (lc === "latin1" || lc === "binary" || lc === "ascii") return 1;
  if (lc === "base64") return 2;
  if (lc === "hex") return 3;
  if (lc === "utf16le" || lc === "utf-16le" || lc === "ucs2" || lc === "ucs-2") return 4;
  if (lc === "base64url") return 5;
  return -1;
}

function tryFastEnd(self: OutgoingMessage, chunk: string | Uint8Array | null, encoding: string | null, callback: StreamCallback | null): boolean {
  if (
    self.finished ||
    self.__destroyed ||
    self._headerSent ||
    self.strictContentLength ||
    self.__kRejectNonStandardBodyWrites ||
    self.__kCorked !== 0 ||
    self.outputData.length !== 0 ||
    self.__kChunkedLength !== 0
  ) {
    return false;
  }
  if (chunk !== null && typeof chunk !== "string" && !(chunk instanceof Uint8Array)) {
    return false;
  }
  const conn = self.__kSocket;
  if (
    conn === null ||
    conn.destroyed ||
    conn.connecting ||
    conn._httpMessage !== self ||
    !conn.writable
  ) {
    return false;
  }
  const handle = conn._handle;
  if (
    handle === null ||
    handle.fd < 0 ||
    handle.__closed ||
    handle.__wq.length !== 0 ||
    handle instanceof FdHandle
  ) {
    return false;
  }
  const ws = conn._writableState as WritableState;
  if (ws.length !== 0 || ws.corked !== 0 || ws.writing || ws.ending || ws.errored !== null) {
    return false;
  }
  const encCode = typeof chunk === "string" ? fastSendEncCode(encoding) : 0;
  if (encCode < 0) return false;

  if (!self._header) {
    if (chunk) {
      self._contentLength = chunkByteLength(chunk, encoding);
    } else {
      self._contentLength = 0;
    }
    self._implicitHeader();
  }
  if (self._headerSent || self._header === null || self.outputData.length !== 0) {
    return false;
  }

  const bodyArg: string | Uint8Array = chunk ? chunk : "";
  const r = __tsn2_hp_send(handle.fd, self._header, bodyArg, encCode, self.chunkedEncoding, self._hasBody, self._trailer);
  if (r >= 0) {
    conn._unrefTimer();
    self._headerSent = true;
    handle.bytesWritten += r;
    if (callback !== null) queueEndCallback(self, callback);
    process.nextTick(onFinish, self);
    self.finished = true;
    self._finish();
    return true;
  }
  if (r <= -1000000) {
    const sent = -1000000 - r;
    const remLen = __tsn2_hp_unsent_len();
    const rem = Buffer.allocUnsafe(remLen);
    __tsn2_hp_take_unsent(rem);
    conn._unrefTimer();
    self._headerSent = true;
    handle.bytesWritten += sent;
    if (callback !== null) queueEndCallback(self, callback);
    conn.write(rem, null, (err?: Error | null) => onFinish(self, err));
    self.finished = true;
    self._finish();
    return true;
  }
  return false;
}

function OutgoingMessage_end(self: OutgoingMessage, chunk: string | Uint8Array | null, encoding: string | null, callback: StreamCallback | null): OutgoingMessage {
  // (the typeof-function argument shuffling is done by OutgoingMessage.end)
  if (tryFastEnd(self, chunk, encoding, callback)) {
    return self;
  }

  let finishCallback: StreamCallback | null = null;

  if (chunk) {
    if (self.finished) {
      onOutgoingError(self,
                      ERR_STREAM_WRITE_AFTER_END(),
                      callback === null ? nop : callback);
      return self;
    }

    if (self.__kSocket) {
      self.__kSocket.cork();
    }

    if (maybePrepareFinalChunk(self, chunk, encoding)) {
      if (callback !== null) {
        queueEndCallback(self, callback);
        callback = null;
      }
      finishCallback = (err?: Error | null) => onFinish(self, err);
    }

    write_(self, chunk, encoding, finishCallback, true);
  } else if (self.finished) {
    if (callback !== null) {
      queueEndCallback(self, callback);
    }
    return self;
  } else if (!self._header) {
    if (self.__kSocket) {
      self.__kSocket.cork();
    }

    self._contentLength = 0;
    self._implicitHeader();
  }

  if (callback !== null)
    queueEndCallback(self, callback);

  if (strictContentLength(self) && self.__kBytesWritten !== self._contentLength) {
    throw ERR_HTTP_CONTENT_LENGTH_MISMATCH(self.__kBytesWritten, self._contentLength as number);
  }

  if (finishCallback === null) {
    const fc = (err?: Error | null) => onFinish(self, err);
    finishCallback = fc;

    if (self._hasBody && self.chunkedEncoding) {
      self._send("0\r\n" + self._trailer + "\r\n", "latin1", fc);
    } else if (!self._headerSent || self.writableLength || chunk) {
      self._send("", "latin1", fc);
    } else {
      process.nextTick(fc);
    }
  }

  if (self.__kSocket) {
    // Fully uncork connection on end().
    (self.__kSocket._writableState as WritableState).corked = 1;
    self.__kSocket.uncork();
  }
  self.__kCorked = 1;
  self.uncork();

  self.finished = true;

  // There is the first message on the outgoing queue, and we've sent
  // everything to the socket.
  if (self.outputData.length === 0 &&
      self.__kSocket &&
      self.__kSocket._httpMessage === self) {
    self._finish();
  }

  return self;
}

// ---------------------------------------------------------------------------------------------------------------
// lib/_http_server.js
// ---------------------------------------------------------------------------------------------------------------

export const STATUS_CODES: Record<number, string> = {
  100: "Continue",                   // RFC 7231 6.2.1
  101: "Switching Protocols",        // RFC 7231 6.2.2
  102: "Processing",                 // RFC 2518 10.1 (obsoleted by RFC 4918)
  103: "Early Hints",                // RFC 8297 2
  200: "OK",                         // RFC 7231 6.3.1
  201: "Created",                    // RFC 7231 6.3.2
  202: "Accepted",                   // RFC 7231 6.3.3
  203: "Non-Authoritative Information", // RFC 7231 6.3.4
  204: "No Content",                 // RFC 7231 6.3.5
  205: "Reset Content",              // RFC 7231 6.3.6
  206: "Partial Content",            // RFC 7233 4.1
  207: "Multi-Status",               // RFC 4918 11.1
  208: "Already Reported",           // RFC 5842 7.1
  226: "IM Used",                    // RFC 3229 10.4.1
  300: "Multiple Choices",           // RFC 7231 6.4.1
  301: "Moved Permanently",          // RFC 7231 6.4.2
  302: "Found",                      // RFC 7231 6.4.3
  303: "See Other",                  // RFC 7231 6.4.4
  304: "Not Modified",               // RFC 7232 4.1
  305: "Use Proxy",                  // RFC 7231 6.4.5
  307: "Temporary Redirect",         // RFC 7231 6.4.7
  308: "Permanent Redirect",         // RFC 7238 3
  400: "Bad Request",                // RFC 7231 6.5.1
  401: "Unauthorized",               // RFC 7235 3.1
  402: "Payment Required",           // RFC 7231 6.5.2
  403: "Forbidden",                  // RFC 7231 6.5.3
  404: "Not Found",                  // RFC 7231 6.5.4
  405: "Method Not Allowed",         // RFC 7231 6.5.5
  406: "Not Acceptable",             // RFC 7231 6.5.6
  407: "Proxy Authentication Required", // RFC 7235 3.2
  408: "Request Timeout",            // RFC 7231 6.5.7
  409: "Conflict",                   // RFC 7231 6.5.8
  410: "Gone",                       // RFC 7231 6.5.9
  411: "Length Required",            // RFC 7231 6.5.10
  412: "Precondition Failed",        // RFC 7232 4.2
  413: "Payload Too Large",          // RFC 7231 6.5.11
  414: "URI Too Long",               // RFC 7231 6.5.12
  415: "Unsupported Media Type",     // RFC 7231 6.5.13
  416: "Range Not Satisfiable",      // RFC 7233 4.4
  417: "Expectation Failed",         // RFC 7231 6.5.14
  418: "I'm a Teapot",               // RFC 7168 2.3.3
  421: "Misdirected Request",        // RFC 7540 9.1.2
  422: "Unprocessable Entity",       // RFC 4918 11.2
  423: "Locked",                     // RFC 4918 11.3
  424: "Failed Dependency",          // RFC 4918 11.4
  425: "Too Early",                  // RFC 8470 5.2
  426: "Upgrade Required",           // RFC 2817 and RFC 7231 6.5.15
  428: "Precondition Required",      // RFC 6585 3
  429: "Too Many Requests",          // RFC 6585 4
  431: "Request Header Fields Too Large", // RFC 6585 5
  451: "Unavailable For Legal Reasons", // RFC 7725 3
  500: "Internal Server Error",      // RFC 7231 6.6.1
  501: "Not Implemented",            // RFC 7231 6.6.2
  502: "Bad Gateway",                // RFC 7231 6.6.3
  503: "Service Unavailable",        // RFC 7231 6.6.4
  504: "Gateway Timeout",            // RFC 7231 6.6.5
  505: "HTTP Version Not Supported", // RFC 7231 6.6.6
  506: "Variant Also Negotiates",    // RFC 2295 8.1
  507: "Insufficient Storage",       // RFC 4918 11.5
  508: "Loop Detected",              // RFC 5842 7.2
  509: "Bandwidth Limit Exceeded",
  510: "Not Extended",               // RFC 2774 7
  511: "Network Authentication Required", // RFC 6585 6
};

export class ServerResponse extends OutgoingMessage {
  declare req: IncomingMessage;
  declare _sent100: boolean;
  declare _expect_continue: boolean;
  statusMessage: string | undefined = undefined;

  constructor(req: IncomingMessage, options?: { highWaterMark?: number; rejectNonStandardBodyWrites?: boolean }) {
    super(options);

    if (req.method === "HEAD") this._hasBody = false;

    this.req = req;
    this.sendDate = true;
    this._sent100 = false;
    this._expect_continue = false;

    if ((req.httpVersionMajor as number) < 1 || (req.httpVersionMinor as number) < 1) {
      const te = req.headers["te"];
      this.useChunkedEncodingByDefault = chunkExpression.test(typeof te === "string" ? te : String(te));
      this.shouldKeepAlive = false;
    }
  }

  // ServerResponse.prototype._finish
  _finish(): void {
    super._finish();
  }

  assignSocket(socket: Socket): void {
    if (socket._httpMessage) {
      throw ERR_HTTP_SOCKET_ASSIGNED();
    }
    socket._httpMessage = this;
    if (
      socket.__httpServerManaged &&
      typeof socket._events.close === "function" &&
      socket._events.newListener === undefined &&
      socket._events.removeListener === undefined
    ) {
      // socketOnClose is the sole 'close' listener and invokes onServerResponseClose(socket) directly
    } else {
      // tsn: onServerResponseClose uses `this` (the socket): one closure per socket, kept on it to remove it again
      socket.__httpOnResClose ??= () => onServerResponseClose(socket);
      socket.on("close", socket.__httpOnResClose);
      socket.__httpResCloseAttached = true;
    }
    this.socket = socket;
    if (this._eventsCount > 0) this.emit("socket", socket);
    if (this.outputData.length > 0 || this.__kNeedDrain || this.finished) this._flush();
  }

  detachSocket(socket: Socket): void {
    if (socket.__httpResCloseAttached) {
      socket.__httpResCloseAttached = false;
      if (socket.__httpOnResClose !== null) socket.removeListener("close", socket.__httpOnResClose);
    }
    socket._httpMessage = null;
    this.socket = null;
  }

  // tsn: writeInformation's headers argument (object / arrays) is only the null form used by writeContinue / writeProcessing
  writeInformation(statusCode: number, cb?: StreamCallback): boolean {
    if (this._header) {
      throw ERR_HTTP_HEADERS_SENT("write");
    }

    if (statusCode === 101) {
      throw ERR_HTTP_INVALID_STATUS_CODE(statusCode);
    }

    const statusMessage = STATUS_CODES[statusCode] || "unknown";
    let head = `HTTP/1.1 ${statusCode} ${statusMessage}\r\n`;

    head += "\r\n";

    return this._writeRaw(head, "ascii", cb ?? null);
  }

  writeContinue(cb?: StreamCallback): void {
    this.writeInformation(100, cb);
    this._sent100 = true;
  }

  writeProcessing(cb?: StreamCallback): void {
    this.writeInformation(102, cb);
  }

  _implicitHeader(): void {
    this.writeHead(this.statusCode);
  }

  // writeHead(statusCode[, statusMessage][, headers]): headers as an object, a flat array or an array of pairs
  writeHead(statusCode: number, reason?: unknown, obj?: unknown): this {
    let msg: string | undefined = undefined;
    let h = obj;
    if (typeof reason === "string") msg = reason;
    else h = obj ?? reason;
    if (Array.isArray(h)) {
      const arr = h as unknown[];
      const flat: string[] = [];
      if (arr.length > 0 && Array.isArray(arr[0])) {
        for (const pair of arr as unknown[][]) for (const x of pair) flat.push(x as string);
      } else {
        for (const x of arr) flat.push(x as string);
      }
      writeHead(this, statusCode, msg, null, flat);
    } else {
      writeHead(this, statusCode, msg, (h as OutgoingHttpHeaders | null | undefined) ?? null, null);
    }
    return this;
  }
  // ServerResponse.prototype.writeHeader = ServerResponse.prototype.writeHead;
  writeHeader(statusCode: number, reason?: unknown, obj?: unknown): this {
    return this.writeHead(statusCode, reason, obj);
  }

  __isServerResponse(): boolean { return true; }
}

function fastStatusLine(code: number, msg: string): string | null {
  switch (code) {
    case 200: return msg === "OK" ? "HTTP/1.1 200 OK\r\n" : null;
    case 201: return msg === "Created" ? "HTTP/1.1 201 Created\r\n" : null;
    case 204: return msg === "No Content" ? "HTTP/1.1 204 No Content\r\n" : null;
    case 301: return msg === "Moved Permanently" ? "HTTP/1.1 301 Moved Permanently\r\n" : null;
    case 302: return msg === "Found" ? "HTTP/1.1 302 Found\r\n" : null;
    case 304: return msg === "Not Modified" ? "HTTP/1.1 304 Not Modified\r\n" : null;
    case 400: return msg === "Bad Request" ? "HTTP/1.1 400 Bad Request\r\n" : null;
    case 401: return msg === "Unauthorized" ? "HTTP/1.1 401 Unauthorized\r\n" : null;
    case 403: return msg === "Forbidden" ? "HTTP/1.1 403 Forbidden\r\n" : null;
    case 404: return msg === "Not Found" ? "HTTP/1.1 404 Not Found\r\n" : null;
    case 500: return msg === "Internal Server Error" ? "HTTP/1.1 500 Internal Server Error\r\n" : null;
    default: return null;
  }
}

function onServerResponseClose(socket: Socket): void {
  // EventEmitter.emit makes a copy of the 'close' listeners array before
  // calling the listeners. detachSocket() unregisters onServerResponseClose
  // but if detachSocket() is called, directly or indirectly, by a 'close'
  // listener, onServerResponseClose is still in that copy of the listeners
  // array. That is, in the example below, b still gets called even though
  // it's been removed by a:
  //
  // const EventEmitter = require('events');
  // const obj = new EventEmitter();
  // obj.on('event', a);
  // obj.on('event', b);
  // function a() { obj.removeListener('event', b) }
  // function b() { throw "BAM!" }
  // obj.emit('event');  // throws
  //
  // Ergo, we need to deal with stale 'close' events and handle the case
  // where the ServerResponse object has already been deconstructed.
  // Fortunately, that requires only a single if check. :-)
  if (socket._httpMessage) {
    emitCloseNT(socket._httpMessage as ServerResponse);
  }
}

function writeHead(self: ServerResponse, statusCode: number, reason: string | undefined, obj: OutgoingHttpHeaders | null, arr: string[] | null): ServerResponse {
  if (self._header) {
    throw ERR_HTTP_HEADERS_SENT("write");
  }

  const originalStatusCode = statusCode;

  statusCode |= 0;
  if (statusCode < 100 || statusCode > 999) {
    throw ERR_HTTP_INVALID_STATUS_CODE(originalStatusCode);
  }

  if (typeof reason === "string") {
    // writeHead(statusCode, reasonPhrase[, headers])
    self.statusMessage = reason;
  } else {
    // writeHead(statusCode[, headers])
    self.statusMessage ||= STATUS_CODES[statusCode] || "unknown";
  }
  self.statusCode = statusCode;

  let outHeaders: Map<string, OutHeader> | null = null;
  let flat: string[] | null = null;
  let headersObj: OutgoingHttpHeaders | null = null;
  if (self.__kOutHeaders) {
    // Slow-case: when progressive API and header fields are passed.
    let k: string;
    if (arr !== null) {
      if (arr.length % 2 !== 0) {
        throw codedTypeError("ERR_INVALID_ARG_VALUE", `The argument 'headers' is invalid. Received [ ${arr.map((s) => "'" + s + "'").join(", ")} ]`);
      }

      // Headers in obj should override previous headers but still
      // allow explicit duplicates. To do so, we first remove any
      // existing conflicts, then use appendHeader.

      for (let n = 0; n < arr.length; n += 2) {
        k = arr[n + 0];
        self.removeHeader(k);
      }

      for (let n = 0; n < arr.length; n += 2) {
        k = arr[n + 0];
        if (k) self.appendHeader(k, arr[n + 1]);
      }
    } else if (obj) {
      const keys = Object.keys(obj);
      // Retain for(;;) loop for performance reasons
      // Refs: https://github.com/nodejs/node/pull/30958
      for (let i = 0; i < keys.length; i++) {
        k = keys[i];
        const v = obj[k];
        if (k) self.__setHeader(k, v);
      }
    }
    // Only progressive api is used
    outHeaders = self.__kOutHeaders;
  } else {
    // Only writeHead() called
    flat = arr;
    headersObj = obj;
  }

  const sm = self.statusMessage as string;
  let statusLine = fastStatusLine(statusCode, sm);
  if (statusLine === null) {
    if (_checkInvalidHeaderChar(sm))
      throw ERR_INVALID_CHAR("statusMessage");
    statusLine = `HTTP/1.1 ${statusCode} ${sm}\r\n`;
  }

  if (statusCode === 204 || statusCode === 304 ||
      (statusCode >= 100 && statusCode <= 199)) {
    // RFC 2616, 10.2.5:
    // The 204 response MUST NOT include a message-body, and thus is always
    // terminated by the first empty line after the header fields.
    // RFC 2616, 10.3.5:
    // The 304 response MUST NOT contain a message-body, and thus is always
    // terminated by the first empty line after the header fields.
    // RFC 2616, 10.1 Informational 1xx:
    // This class of status code indicates a provisional response,
    // consisting only of the Status-Line and optional headers, and is
    // terminated by an empty line.
    self._hasBody = false;
  }

  // Don't keep alive connections where the client expects 100 Continue
  // but we sent a final status; they may put extra bytes on the wire.
  if (self._expect_continue && !self._sent100) {
    self.shouldKeepAlive = false;
  }

  self._storeHeader(statusLine, outHeaders, flat, headersObj);

  return self;
}

// the options http.createServer takes (@types/node's ServerOptions subset)
export interface ServerOptions {
  maxHeaderSize?: number;
  insecureHTTPParser?: boolean;
  requestTimeout?: number;
  headersTimeout?: number;
  keepAliveTimeout?: number;
  keepAliveTimeoutBuffer?: number;
  connectionsCheckingInterval?: number;
  requireHostHeader?: boolean;
  joinDuplicateHeaders?: boolean;
  rejectNonStandardBodyWrites?: boolean;
  noDelay?: boolean;
  keepAlive?: boolean;
  keepAliveInitialDelay?: number;
  highWaterMark?: number;
  uniqueHeaders?: string[];
}

// tsn: Node's C++ ConnectionsList (the parsers of a server's connections, with the time their current message started)
class ConnectionsList {
  list: HTTPParser[] = [];
  push(p: HTTPParser): void {
    if (!this.list.includes(p)) this.list.push(p);
  }
  pop(p: HTTPParser): void {
    const i = this.list.indexOf(p);
    if (i >= 0) this.list.splice(i, 1);
  }
  all(): HTTPParser[] {
    return this.list.slice();
  }
  idle(): HTTPParser[] {
    return this.list.filter((p) => p.__h < 0 || __tsn2_hp_msg_start(p.__h) === 0);
  }
  // parsers whose headers did not complete within headersTimeout, or whose request did not within requestTimeout
  expired(headersTimeout: number, requestTimeout: number): HTTPParser[] {
    const now = __tsn2_wall_now_ms();
    const out: HTTPParser[] = [];
    for (const p of this.list.slice()) {
      const start = p.__h >= 0 ? __tsn2_hp_msg_start(p.__h) : 0;
      if (start === 0) continue;
      if ((!__tsn2_hp_headers_done(p.__h) && headersTimeout > 0 && now - start > headersTimeout) ||
          (requestTimeout > 0 && now - start > requestTimeout)) {
        __tsn2_hp_clear_msg_start(p.__h);
        this.pop(p);
        out.push(p);
      }
    }
    return out;
  }
}

export class http_Server extends NetServer {
  maxHeaderSize: number | undefined;
  insecureHTTPParser: boolean | undefined;
  httpValidation: string | undefined;
  requestTimeout: number;
  headersTimeout: number;
  keepAliveTimeout: number;
  keepAliveTimeoutBuffer: number;
  connectionsCheckingInterval: number;
  requireHostHeader: boolean;
  joinDuplicateHeaders: boolean | undefined;
  rejectNonStandardBodyWrites: boolean;
  httpAllowHalfOpen: boolean;
  timeout: number;
  maxHeadersCount: number | null;
  maxRequestsPerSocket: number;
  __kUniqueHeaders: Set<string> | null;
  __kConnections: ConnectionsList | null = null;
  __kConnectionsCheckingInterval: UnrefTimer | null = null;

  constructor(opts?: unknown, listener?: (req: IncomingMessage, res: ServerResponse) => void) {
    let options: ServerOptions | undefined;
    let requestListener = listener;
    if (typeof opts === "function") {
      requestListener = opts as (req: IncomingMessage, res: ServerResponse) => void;
      options = {};
    } else if (opts === null || opts === undefined) {
      options = {};
    } else if (typeof opts === "object") {
      options = opts as ServerOptions;
    } else {
      throw codedTypeError("ERR_INVALID_ARG_TYPE", `The "options" argument must be of type object.`);
    }
    // net.Server.call(this, { allowHalfOpen: true, noDelay: options.noDelay ?? true, keepAlive, keepAliveInitialDelay, highWaterMark });
    super({ allowHalfOpen: true, noDelay: options?.noDelay ?? true,
            keepAlive: options?.keepAlive,
            keepAliveInitialDelay: options?.keepAliveInitialDelay,
            highWaterMark: options?.highWaterMark }, undefined);

    // storeHTTPOptions.call(this, options);（tsn: inlined: the fields must be initialized in the constructor）
    this.maxHeaderSize = options?.maxHeaderSize;
    this.insecureHTTPParser = options?.insecureHTTPParser;
    this.httpValidation = undefined;
    const requestTimeout = options?.requestTimeout;
    if (requestTimeout !== undefined) {
      this.requestTimeout = requestTimeout;
    } else {
      this.requestTimeout = 300_000; // 5 minutes
    }
    const headersTimeout = options?.headersTimeout;
    if (headersTimeout !== undefined) {
      this.headersTimeout = headersTimeout;
    } else {
      this.headersTimeout = Math.min(60_000, this.requestTimeout); // Minimum between 60 seconds or requestTimeout
    }
    if (this.requestTimeout > 0 && this.headersTimeout > 0 && this.headersTimeout > this.requestTimeout) {
      throw codedRangeError("ERR_OUT_OF_RANGE", `The value of "headersTimeout" is out of range. It must be <= requestTimeout. Received ${headersTimeout}`);
    }
    this.keepAliveTimeout = options?.keepAliveTimeout ?? 5_000; // 5 seconds;
    this.keepAliveTimeoutBuffer = options?.keepAliveTimeoutBuffer ?? 1000;
    this.connectionsCheckingInterval = options?.connectionsCheckingInterval ?? 30_000; // 30 seconds
    this.requireHostHeader = options?.requireHostHeader ?? true;
    this.joinDuplicateHeaders = options?.joinDuplicateHeaders;
    this.rejectNonStandardBodyWrites = options?.rejectNonStandardBodyWrites ?? false;

    if (requestListener) {
      this.on("request", requestListener);
    }

    // Similar option to this. Too lazy to write my own docs.
    // http://www.squid-cache.org/Doc/config/half_closed_clients/
    // https://wiki.squid-cache.org/SquidFaq/InnerWorkings#What_is_a_half-closed_filedescriptor.3F
    this.httpAllowHalfOpen = false;

    this.on("connection", (sock: Socket) => connectionListenerInternal(this, sock));
    this.on("listening", () => setupConnectionsTracking(this));

    this.timeout = 0;
    this.maxHeadersCount = null;
    this.maxRequestsPerSocket = 0;

    this.__kUniqueHeaders = parseUniqueHeadersOption(options?.uniqueHeaders);
  }

  close(cb?: (err?: Error | null) => void): http_Server {
    httpServerPreClose(this);
    super.close(cb);
    return this;
  }

  closeAllConnections(): void {
    if (!this.__kConnections) {
      return;
    }

    const connections = this.__kConnections.all();

    for (let i = 0, l = connections.length; i < l; i++) {
      connections[i].socket?.destroy();
    }
  }

  closeIdleConnections(): void {
    if (!this.__kConnections) {
      return;
    }

    const connections = this.__kConnections.idle();

    for (let i = 0, l = connections.length; i < l; i++) {
      const socket = connections[i].socket;
      if (socket === null) continue;
      const msg = socket._httpMessage as OutgoingMessage | null;
      if (msg && !msg.finished) {
        continue;
      }

      socket.destroy();
    }
  }

  setTimeout(msecs: number, callback?: (socket: Socket) => void): http_Server {
    this.timeout = msecs;
    if (callback)
      this.on("timeout", (...a: unknown[]) => callback(a[0] as Socket));
    return this;
  }
}

function parseUniqueHeadersOption(headers: string[] | undefined): Set<string> | null {
  if (!Array.isArray(headers)) {
    return null;
  }

  const unique = new Set<string>();
  const l = headers.length;
  for (let i = 0; i < l; i++) {
    unique.add(headers[i].toLowerCase());
  }

  return unique;
}

function setupConnectionsTracking(server: http_Server): void {
  // Start connection handling
  server.__kConnections ||= new ConnectionsList();

  // This checker is started without checking whether any headersTimeout or requestTimeout is non zero
  // otherwise it would not be started if such timeouts are modified after createServer.
  if (server.__kConnectionsCheckingInterval) {
    server.__kConnectionsCheckingInterval.close();
  }
  server.__kConnectionsCheckingInterval = new UnrefTimer(() => checkConnections(server), server.connectionsCheckingInterval, true);
}

function httpServerPreClose(server: http_Server): void {
  server.closeIdleConnections();
  if (server.__kConnectionsCheckingInterval) {
    server.__kConnectionsCheckingInterval.close();
    server.__kConnectionsCheckingInterval = null;
  }
}

function checkConnections(server: http_Server): void {
  const headersTimeout =
    Number.isFinite(server.headersTimeout) && server.headersTimeout >= 0 ?
      server.headersTimeout : 0;
  const requestTimeout =
    Number.isFinite(server.requestTimeout) && server.requestTimeout >= 0 ?
      server.requestTimeout : 0;

  if (headersTimeout === 0 && requestTimeout === 0) {
    return;
  }

  const expired = (server.__kConnections as ConnectionsList).expired(headersTimeout, requestTimeout);

  for (let i = 0; i < expired.length; i++) {
    const socket = expired[i].socket;

    if (socket) {
      onRequestTimeout(socket);
    }
  }
}

// the per-connection `state` object
class ConnState {
  declare server: http_Server;
  declare socket: Socket;
  declare onData: Listener;
  declare onEnd: Listener;
  declare onClose: Listener;
  declare onDrain: Listener;
  declare onError: Listener;
  declare onTimeout: Listener;
  declare onPendingData: (delta: number) => void;
  outgoing: ServerResponse[] = [];
  incoming: IncomingMessage[] = [];
  outgoingData: number = 0;
  requestsCount: number = 0;
  keepAliveTimeoutSet: boolean = false;
  constructor(server: http_Server, socket: Socket) {
    this.server = server;
    this.socket = socket;
    this.onPendingData = (delta: number) => updateOutgoingData(socket, this, delta);
  }
}

function connectionListenerInternal(server: http_Server, socket: Socket): void {
  socket.server = server;

  // If the user has added a listener to the server,
  // request, or response, then it's their responsibility.
  // otherwise, destroy on timeout by default
  if (server.timeout)
    socket.setTimeout(server.timeout);
  const state = new ConnState(server, socket);
  // tsn: socketOnTimeout / socketOnError use `this` (the socket): closures over it
  state.onTimeout = () => socketOnTimeout(socket);
  state.onError = (e: Error) => socketOnError(socket, state, e);
  socket.__httpOnError = state.onError;
  socket.on("timeout", state.onTimeout);

  const parser = newParser();

  const lenientFlags = calculateLenientFlags(server.httpValidation, server.insecureHTTPParser);

  parser.initialize(
    HTTPParser.REQUEST,
    server.maxHeaderSize || 0,
    lenientFlags,
  );
  server.__kConnections?.push(parser);
  parser.socket = socket;
  socket.parser = parser;

  // Propagate headers limit from server instance to parser
  if (typeof server.maxHeadersCount === "number") {
    parser.maxHeaderPairs = server.maxHeadersCount << 1;
  }

  state.onData = (d: Buffer) => socketOnData(server, socket, parser, state, d);
  state.onEnd = () => socketOnEnd(server, socket, parser, state);
  state.onClose = () => socketOnClose(socket, state);
  state.onDrain = () => socketOnDrain(socket, state);
  socket.on("data", state.onData);
  socket.on("error", state.onError);
  socket.on("end", state.onEnd);
  socket.on("close", state.onClose);
  socket.on("drain", state.onDrain);
  socket.__httpServerManaged = true;
  if (socket._handle !== null) {
    socket._handle.__httpOnData = state.onData;
    socket._handle.__httpConsume = (rbuf: Buffer, len: number) => socketOnDataFast(server, socket, parser, state, rbuf, len);
  }
  parser.onIncoming = (req: IncomingMessage, keepAlive: boolean, hasHost: boolean, hasExpect: boolean) =>
    parserOnIncoming(server, socket, parser, state, req, keepAlive, hasHost, hasExpect);

  // We are consuming socket, so it won't get any actual data
  // tsn: the parser never consumes the handle (parser.consume): data comes through the socket's 'data' events, so the
  //      resume / pause hooks (onSocketResume / onSocketPause), the socket listener wrappers and kOnExecute are not needed
  socket.__httpSetEncodingForbidden = true; // socket.setEncoding = socketSetEncoding; (see Socket.setEncoding in net.ts)

  socket._paused = false;
}

function updateOutgoingData(socket: Socket, state: ConnState, delta: number): void {
  state.outgoingData += delta;
  socketOnDrain(socket, state);
}

function socketOnDrain(socket: Socket, state: ConnState): void {
  const needPause = state.outgoingData > socket.writableHighWaterMark;

  // If we previously paused, then start reading again.
  if (socket._paused && !needPause) {
    socket._paused = false;
    if (socket.parser)
      (socket.parser as HTTPParser).resume();
    socket.resume();
  }

  const msg = socket._httpMessage as OutgoingMessage | null;
  if (msg && !msg.finished && msg.__kNeedDrain && msg.writableLength === 0) {
    msg.__kNeedDrain = false;
    msg.emit("drain");
  }
}

function socketOnTimeout(socket: Socket): void {
  const parser = socket.parser as HTTPParser | null;
  const req = parser?.incoming;
  const reqTimeout = req && !req.complete && req.emit("timeout", socket);
  const res = socket._httpMessage as OutgoingMessage | null;
  const resTimeout = res && res.emit("timeout", socket);
  const serverTimeout = (socket.server as http_Server).emit("timeout", socket);

  if (!reqTimeout && !resTimeout && !serverTimeout)
    socket.destroy();
}

function socketOnClose(socket: Socket, state: ConnState): void {
  freeParserOf(socket);
  abortIncoming(state.incoming);
  abortOutgoing(state.outgoing);
  if (!socket.__httpResCloseAttached) onServerResponseClose(socket);
}

function freeParserOf(socket: Socket): void {
  const parser = socket.parser as HTTPParser | null;
  const server = socket.server as http_Server | null;
  if (parser !== null && server !== null) server.__kConnections?.pop(parser);
  freeParser(parser, null, socket);
}

function abortIncoming(incoming: IncomingMessage[]): void {
  while (incoming.length) {
    const req = incoming.shift() as IncomingMessage;
    req.destroy(new ConnResetException("aborted"));
  }
  // Abort socket._httpMessage ?
}

function abortOutgoing(outgoing: ServerResponse[]): void {
  while (outgoing.length) {
    const req = outgoing.shift() as ServerResponse;
    req.destroy(new ConnResetException("aborted"));
  }
}

function socketOnEnd(server: http_Server, socket: Socket, parser: HTTPParser, state: ConnState): void {
  const ret = parser.finish();

  if (ret instanceof Error) {
    socketOnError(socket, state, ret);
  } else if (!server.httpAllowHalfOpen) {
    socket.end();
  } else if (state.outgoing.length) {
    state.outgoing[state.outgoing.length - 1]._last = true;
  } else if (socket._httpMessage) {
    (socket._httpMessage as OutgoingMessage)._last = true;
  } else {
    socket.end();
  }
}

function socketOnData(server: http_Server, socket: Socket, parser: HTTPParser, state: ConnState, d: Buffer): void {
  const ret = parser.execute(d);
  onParserExecuteCommon(server, socket, parser, state, ret, d);
}

function socketOnDataFast(server: http_Server, socket: Socket, parser: HTTPParser, state: ConnState, rbuf: Buffer, len: number): void {
  const ret = parser.executeLen(rbuf, len);
  if (ret instanceof HTTPParserError || parser.incoming?.upgrade) {
    const owned = Buffer.allocUnsafe(len);
    __tsn2_bytes_copy(owned, 0, rbuf, 0, len);
    onParserExecuteCommon(server, socket, parser, state, ret, owned);
    return;
  }
  onParserExecuteCommon(server, socket, parser, state, ret, undefined);
}

function onRequestTimeout(socket: Socket): void {
  // tsn: socketOnError.call(socket, …) needs the connection's state: the socket keeps the bound handler
  const onErr = socket.__httpOnError;
  if (onErr !== null) onErr(ERR_HTTP_REQUEST_TIMEOUT());
}

const noop = (...a: unknown[]): void => {};
const badRequestResponse = Buffer.from(
  `HTTP/1.1 400 ${STATUS_CODES[400]}\r\n` +
  "Connection: close\r\n\r\n", "ascii",
);
const requestTimeoutResponse = Buffer.from(
  `HTTP/1.1 408 ${STATUS_CODES[408]}\r\n` +
  "Connection: close\r\n\r\n", "ascii",
);
const requestHeaderFieldsTooLargeResponse = Buffer.from(
  `HTTP/1.1 431 ${STATUS_CODES[431]}\r\n` +
  "Connection: close\r\n\r\n", "ascii",
);

const requestChunkExtensionsTooLargeResponse = Buffer.from(
  `HTTP/1.1 413 ${STATUS_CODES[413]}\r\n` +
  "Connection: close\r\n\r\n", "ascii",
);

function socketOnError(socket: Socket, state: ConnState, e: Error): void {
  // Ignore further errors
  socket.removeListener("error", state.onError);

  if (socket.listenerCount("error") === 0) {
    socket.on("error", noop);
  }

  if (!(socket.server as http_Server).emit("clientError", e, socket)) {
    // Caution must be taken to avoid corrupting the remote peer.
    // Reply an error segment if there is no in-flight `ServerResponse`,
    // or no data of the in-flight one has been written yet to this socket.
    const msg = socket._httpMessage as OutgoingMessage | null;
    if (socket.writable &&
        (!msg || !msg._headerSent)) {
      let response: Buffer;

      switch ((e as HTTPParserError).code) {
        case "HPE_HEADER_OVERFLOW":
          response = requestHeaderFieldsTooLargeResponse;
          break;
        case "HPE_CHUNK_EXTENSIONS_OVERFLOW":
          response = requestChunkExtensionsTooLargeResponse;
          break;
        case "ERR_HTTP_REQUEST_TIMEOUT":
          response = requestTimeoutResponse;
          break;
        default:
          response = badRequestResponse;
          break;
      }

      socket.write(response);
    }
    socket.destroy(e);
  }
}

function onParserExecuteCommon(server: http_Server, socket: Socket, parser: HTTPParser, state: ConnState, ret: number | HTTPParserError, d: Buffer | undefined): void {
  if (ret instanceof HTTPParserError) {
    prepareError(ret, parser, d);
    socketOnError(socket, state, ret);
  } else if (parser.incoming?.upgrade) {
    // Upgrade or CONNECT
    const req = parser.incoming;

    d ||= parser.getCurrentBuffer();

    socket.removeListener("data", state.onData);
    socket.removeListener("end", state.onEnd);
    socket.removeListener("close", state.onClose);
    socket.removeListener("drain", state.onDrain);
    socket.removeListener("error", state.onError);
    socket.removeListener("timeout", state.onTimeout);
    parser.finish();
    freeParserOf(socket);

    const eventName = req.method === "CONNECT" ? "connect" : "upgrade";
    if (server.listenerCount(eventName) > 0) {
      const bodyHead = d.subarray(ret as number, d.length);

      socket.readableFlowing = null;

      server.emit(eventName, req, socket, bodyHead);
    } else {
      // Got CONNECT method, but have no handler.
      socket.destroy();
    }
  } else if (parser.incoming && parser.incoming.method === "PRI") {
    socket.destroy();
  }

  if (socket._paused && socket.parser) {
    (socket.parser as HTTPParser).pause();
  }
}

function clearIncoming(req: IncomingMessage): void {
  const parser = req.socket?.parser as HTTPParser | null | undefined;
  // Reset the .incoming property so that the request object can be gc'ed.
  if (parser && parser.incoming === req) {
    if (req.readableEnded) {
      parser.incoming = null;
    } else {
      req.on("end", (...a: unknown[]) => clearIncoming(req));
    }
  }
}

function resOnFinish(req: IncomingMessage, res: ServerResponse, socket: Socket, state: ConnState, server: http_Server): void {
  // Usually the first incoming element should be our request.  it may
  // be that in the case abortIncoming() was called that the incoming
  // array will be empty.
  state.incoming.shift();

  // If the user never called req.read(), and didn't pipe() or
  // .resume() or .on('data'), then we call req._dump() so that the
  // bytes will be pulled off the wire.
  const rs = req._readableState as ReadableState;
  if (!req._consuming && !rs.resumeScheduled) {
    if (req.complete && rs.length === 0 && req._eventsCount === 0) {
      req._dumpAndCloseReadable();
    } else {
      req._dump();
    }
  }

  res.detachSocket(socket);
  clearIncoming(req);
  process.nextTick(emitCloseNT, res);

  if (res._last) {
    socket.destroySoon();
  } else if (state.outgoing.length === 0) {
    const keepAliveTimeout = Number.isFinite(server.keepAliveTimeout) && server.keepAliveTimeout >= 0 ?
      server.keepAliveTimeout : 0;
    const keepAliveTimeoutBuffer = Number.isFinite(server.keepAliveTimeoutBuffer) && server.keepAliveTimeoutBuffer >= 0 ?
      server.keepAliveTimeoutBuffer : 1e3;

    if (keepAliveTimeout) {
      socket.setTimeout(keepAliveTimeout + keepAliveTimeoutBuffer);
      state.keepAliveTimeoutSet = true;
    }
  } else {
    // Start sending the next message
    const m = state.outgoing.shift();
    if (m) {
      m.assignSocket(socket);
    }
  }
}

function emitCloseNT(self: ServerResponse): void {
  if (!self._closed) {
    self.destroyed = true;
    self._closed = true;
    if (self._eventsCount > 0) self.emit("close");
  }
}

function hasBodyHeaders(headers: IncomingHttpHeaders): boolean {
  return (headers["content-length"] !== undefined) || (headers["transfer-encoding"] !== undefined);
}

// The following callback is issued after the headers have been read on a
// new message. In this callback we setup the response object and pass it
// to the user.
function parserOnIncoming(
  server: http_Server,
  socket: Socket,
  parser: HTTPParser,
  state: ConnState,
  req: IncomingMessage,
  keepAlive: boolean,
  hasHost: boolean,
  hasExpect: boolean,
): number {
  resetSocketTimeout(server, socket, state);

  if (req.upgrade) {
    // tsn: server.shouldUpgradeCallback (an option) is not supported: the default, "has 'upgrade' listeners"
    req.upgrade = req.method === "CONNECT" ||
                  server.listenerCount("upgrade") > 0;
    if (req.upgrade)
      return 2;
  }

  state.incoming.push(req);

  // If the writable end isn't consuming, then stop reading
  // so that we don't become overwhelmed by a flood of
  // pipelined requests that may never be resolved.
  if (!socket._paused) {
    const ws = socket._writableState as WritableState;
    if (ws.needDrain || state.outgoingData >= socket.writableHighWaterMark) {
      socket._paused = true;
      // We also need to pause the parser, but don't do that until after
      // the call to execute, because we may still be processing the last
      // chunk.
      socket.pause();
    }
  }

  const wHwm = socket.writableHighWaterMark;
  const rejectNonStandard = server.rejectNonStandardBodyWrites;
  const res =
    wHwm === kDefaultHwm && !rejectNonStandard
      ? new ServerResponse(req)
      : new ServerResponse(req, {
          highWaterMark: wHwm,
          rejectNonStandardBodyWrites: rejectNonStandard,
        });
  res._keepAliveTimeout = server.keepAliveTimeout;
  res._maxRequestsPerSocket = server.maxRequestsPerSocket;
  res._onPendingData = state.onPendingData;

  res.shouldKeepAlive = keepAlive;
  res.__kUniqueHeaders = server.__kUniqueHeaders;

  if (socket._httpMessage) {
    // There are already pending outgoing res, append.
    state.outgoing.push(res);
  } else {
    res.assignSocket(socket);
  }

  // When we're finished writing the response, check if this is the last
  // response, if so destroy the socket.
  res.__srvConnState = state;

  let handled = false;


  if (req.httpVersionMajor === 1 && req.httpVersionMinor === 1) {

    // From RFC 7230 5.4 https://datatracker.ietf.org/doc/html/rfc7230#section-5.4
    // A server MUST respond with a 400 (Bad Request) status code to any
    // HTTP/1.1 request message that lacks a Host header field
    if (
      server.requireHostHeader &&
      (!hasHost || (parser.maxHeaderPairs > 0 && req.__kHeadersCount >= parser.maxHeaderPairs && req.headers["host"] === undefined))
    ) {
      res.writeHead(400, ["Connection", "close"]);
      res.end();
      return 0;
    }

    const isRequestsLimitSet = (
      typeof server.maxRequestsPerSocket === "number" &&
      server.maxRequestsPerSocket > 0
    );

    if (isRequestsLimitSet) {
      state.requestsCount++;
      res.maxRequestsOnConnectionReached = (
        server.maxRequestsPerSocket <= state.requestsCount);
    }

    if (isRequestsLimitSet &&
      (server.maxRequestsPerSocket < state.requestsCount)) {
      handled = true;
      server.emit("dropRequest", req, socket);
      res.writeHead(503);
      res.end();
    } else if (hasExpect && req.headers["expect"] !== undefined) {
      handled = true;

      if (continueExpression.test(req.headers["expect"] as string)) {
        res._expect_continue = true;
        if (server.listenerCount("checkContinue") > 0) {
          server.emit("checkContinue", req, res);
        } else {
          res.writeContinue();
          server.emit("request", req, res);
        }
      } else if (server.listenerCount("checkExpectation") > 0) {
        server.emit("checkExpectation", req, res);
      } else {
        res.writeHead(417);
        res.end();
      }
    }
  }

  if (!handled) {
    server.emit("request", req, res);
  }

  return 0;  // No special treatment.
}

function resetSocketTimeout(server: http_Server, socket: Socket, state: ConnState): void {
  if (!state.keepAliveTimeoutSet)
    return;

  socket.setTimeout(server.timeout || 0);
  state.keepAliveTimeoutSet = false;
}

// ---------------------------------------------------------------------------------------------------------------
// lib/_http_agent.js and lib/_http_client.js (the HTTP client side), Node v24.21.0
// ---------------------------------------------------------------------------------------------------------------
//
// Same porting rules as above. Client-specific rewrites (each also marked at its site):
//   - tsn: the request options are one interface (ClientRequestArgs: @types/node's ClientRequestArgs maps to it by name, and
//     its RequestOptions / https options convert to it field by field); the original's
//     `{ __proto__: null, ...a, ...b }` merges are field-wise copies of the defined fields (tsn objects cannot tell an absent
//     field from one set to undefined, so `{ port: undefined }` does not override a port given earlier).
//   - tsn: socketOnData / socketOnEnd are clientSocketOnData / clientSocketOnEnd (the server's have the same names).
//   - tsn: the socket listeners the original installs with `this` = socket (socketOnData, socketOnEnd, socketCloseListener,
//     socketErrorListener, ondrain, responseOnTimeout) are closures kept on the request (ClientRequest.__l), so that the
//     same function can be removed again as in the original.
//   - tsn: the env proxy support (`proxyEnv`, NODE_USE_ENV_PROXY: kProxyConfig, rewriteForProxiedHttp), the `lookup`
//     option, `signal`, keylog, async_hooks (AsyncResource / asyncResetHandle), diagnostics_channel, perf hooks and trace
//     events are not ported; the free-socket data guard watches the socket's 'data' event instead of the handle's onread.

export interface ClientRequestArgs {
  _defaultAgent?: http_Agent;
  agent?: http_Agent | boolean;
  auth?: string | null;
  createConnection?: (options: ClientRequestArgs, oncreate: (err: Error | null, socket: Duplex) => void) => Duplex | null | undefined;
  defaultPort?: number | string;
  family?: number;
  headers?: OutgoingHttpHeaders | readonly string[];
  host?: string | null;
  hostname?: string | null;
  insecureHTTPParser?: boolean;
  localAddress?: string;
  localPort?: number;
  maxHeaderSize?: number;
  method?: string;
  path?: string | null;
  port?: number | string | null;
  protocol?: string | null;
  setDefaultHeaders?: boolean;
  setHost?: boolean;
  socketPath?: string;
  timeout?: number;
  uniqueHeaders?: string[];
  joinDuplicateHeaders?: boolean;
  highWaterMark?: number;
  // Node 24 options not in @types/node 22's ClientRequestArgs
  httpValidation?: string;
  // fields the Agent and the TLS layer read from the merged options (the original's options objects carry them along)
  servername?: string;
  keepAlive?: boolean;
  keepAliveInitialDelay?: number;
  noDelay?: boolean;
  _agentKey?: string;
  // TLS options (https.request / https.Agent: tls.SecureContextOptions, tls.ConnectionOptions), carried to tls.connect
  ca?: string | Buffer | (string | Buffer)[];
  cert?: string | Buffer | (string | Buffer)[];
  key?: string | Buffer | (string | Buffer)[];
  passphrase?: string;
  pfx?: unknown;
  ciphers?: string;
  sigalgs?: string;
  crl?: unknown;
  ecdhCurve?: string;
  honorCipherOrder?: boolean;
  minVersion?: string;
  maxVersion?: string;
  secureProtocol?: string;
  secureContext?: SecureContext;
  rejectUnauthorized?: boolean;
  checkServerIdentity?: (hostname: string, cert: PeerCertificate) => Error | undefined;
  ALPNProtocols?: string[];
  // https: kPerRequestCheckServerIdentity
  _perRequestCheckServerIdentity?: number;
}

// @types/node's RequestOptions (an empty extension of ClientRequestArgs) maps here; a value of it converts to
// ClientRequestArgs field by field
export interface RequestOptions extends ClientRequestArgs {}

export interface AgentOptions {
  keepAlive?: boolean;
  keepAliveMsecs?: number;
  maxSockets?: number;
  maxTotalSockets?: number;
  maxFreeSockets?: number;
  scheduling?: string;
  timeout?: number;
  noDelay?: boolean;
  defaultPort?: number;
  protocol?: string;
  agentKeepAliveTimeoutBuffer?: number;
  // https.Agent
  maxCachedSessions?: number;
  servername?: string;
  // TLS options (https.request / https.Agent: tls.SecureContextOptions, tls.ConnectionOptions), carried to tls.connect
  ca?: string | Buffer | (string | Buffer)[];
  cert?: string | Buffer | (string | Buffer)[];
  key?: string | Buffer | (string | Buffer)[];
  passphrase?: string;
  pfx?: unknown;
  ciphers?: string;
  sigalgs?: string;
  crl?: unknown;
  ecdhCurve?: string;
  honorCipherOrder?: boolean;
  minVersion?: string;
  maxVersion?: string;
  secureProtocol?: string;
  secureContext?: SecureContext;
  rejectUnauthorized?: boolean;
  checkServerIdentity?: (hostname: string, cert: PeerCertificate) => Error | undefined;
  ALPNProtocols?: string[];
}

function ERR_INVALID_PROTOCOL(protocol: string, expected: string): TypeError {
  return codedTypeError("ERR_INVALID_PROTOCOL", `Protocol "${protocol}" not supported. Expected "${expected}"`);
}
function ERR_UNESCAPED_CHARACTERS(name: string): TypeError {
  return codedTypeError("ERR_UNESCAPED_CHARACTERS", `${name} contains unescaped characters`);
}
function ERR_INVALID_ARG_VALUE_ONEOF(name: string, value: string, allowed: string[]): TypeError {
  return codedTypeError("ERR_INVALID_ARG_VALUE",
    `The property '${name}' must be one of: ${allowed.map((s) => "'" + s + "'").join(", ")}. Received '${value}'`);
}

// internal/timers getTimerDuration
function getTimerDuration(msecs: number, name: string): number {
  if (!(msecs >= 0) || msecs > 4294967295) {
    throw codedRangeError("ERR_OUT_OF_RANGE", `The value of "${name}" is out of range. It must be >= 0 && <= 4294967295. Received ${msecs}`);
  }
  // Ensure that msecs fits into signed int32
  if (msecs > 2147483647) {
    // tsn: the TimeoutOverflowWarning is not emitted
    return 2147483647;
  }
  return msecs;
}

// internal/url urlToHttpOptions
export function urlToHttpOptions(url: URL): ClientRequestArgs {
  const hostname = url.hostname;
  const pathname = url.pathname;
  const search = url.search;
  const options: ClientRequestArgs = {
    protocol: url.protocol,
    hostname: hostname && hostname[0] === "[" ? hostname.slice(1, -1) : hostname,
    path: `${pathname || ""}${search || ""}`,
  };
  if (url.port !== "") {
    options.port = Number(url.port);
  }
  if (url.username || url.password) {
    options.auth = `${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`;
  }
  return options;
}

// tsn: `ObjectAssign({ __proto__: null }, a, b)` / `{ __proto__: null, ...a, ...b }`: the defined fields of `b` over `a`
export function mergeRequestOptions(a: ClientRequestArgs | null | undefined, b: ClientRequestArgs | null | undefined): ClientRequestArgs {
  const o: ClientRequestArgs = {};
  const srcs: ClientRequestArgs[] = [];
  if (a) srcs.push(a);
  if (b) srcs.push(b);
  for (const s of srcs) {
    if (s._defaultAgent !== undefined) o._defaultAgent = s._defaultAgent;
    if (s.agent !== undefined) o.agent = s.agent;
    if (s.auth !== undefined) o.auth = s.auth;
    if (s.createConnection !== undefined) o.createConnection = s.createConnection;
    if (s.defaultPort !== undefined) o.defaultPort = s.defaultPort;
    if (s.family !== undefined) o.family = s.family;
    if (s.headers !== undefined) o.headers = s.headers;
    if (s.host !== undefined) o.host = s.host;
    if (s.hostname !== undefined) o.hostname = s.hostname;
    if (s.insecureHTTPParser !== undefined) o.insecureHTTPParser = s.insecureHTTPParser;
    if (s.localAddress !== undefined) o.localAddress = s.localAddress;
    if (s.localPort !== undefined) o.localPort = s.localPort;
    if (s.maxHeaderSize !== undefined) o.maxHeaderSize = s.maxHeaderSize;
    if (s.method !== undefined) o.method = s.method;
    if (s.path !== undefined) o.path = s.path;
    if (s.port !== undefined) o.port = s.port;
    if (s.protocol !== undefined) o.protocol = s.protocol;
    if (s.setDefaultHeaders !== undefined) o.setDefaultHeaders = s.setDefaultHeaders;
    if (s.setHost !== undefined) o.setHost = s.setHost;
    if (s.socketPath !== undefined) o.socketPath = s.socketPath;
    if (s.timeout !== undefined) o.timeout = s.timeout;
    if (s.uniqueHeaders !== undefined) o.uniqueHeaders = s.uniqueHeaders;
    if (s.joinDuplicateHeaders !== undefined) o.joinDuplicateHeaders = s.joinDuplicateHeaders;
    if (s.highWaterMark !== undefined) o.highWaterMark = s.highWaterMark;
    if (s.httpValidation !== undefined) o.httpValidation = s.httpValidation;
    if (s.servername !== undefined) o.servername = s.servername;
    if (s.keepAlive !== undefined) o.keepAlive = s.keepAlive;
    if (s.keepAliveInitialDelay !== undefined) o.keepAliveInitialDelay = s.keepAliveInitialDelay;
    if (s.noDelay !== undefined) o.noDelay = s.noDelay;
    if (s._agentKey !== undefined) o._agentKey = s._agentKey;
    if (s.ca !== undefined) o.ca = s.ca;
    if (s.cert !== undefined) o.cert = s.cert;
    if (s.key !== undefined) o.key = s.key;
    if (s.passphrase !== undefined) o.passphrase = s.passphrase;
    if (s.pfx !== undefined) o.pfx = s.pfx;
    if (s.ciphers !== undefined) o.ciphers = s.ciphers;
    if (s.sigalgs !== undefined) o.sigalgs = s.sigalgs;
    if (s.crl !== undefined) o.crl = s.crl;
    if (s.ecdhCurve !== undefined) o.ecdhCurve = s.ecdhCurve;
    if (s.honorCipherOrder !== undefined) o.honorCipherOrder = s.honorCipherOrder;
    if (s.minVersion !== undefined) o.minVersion = s.minVersion;
    if (s.maxVersion !== undefined) o.maxVersion = s.maxVersion;
    if (s.secureProtocol !== undefined) o.secureProtocol = s.secureProtocol;
    if (s.secureContext !== undefined) o.secureContext = s.secureContext;
    if (s.rejectUnauthorized !== undefined) o.rejectUnauthorized = s.rejectUnauthorized;
    if (s.checkServerIdentity !== undefined) o.checkServerIdentity = s.checkServerIdentity;
    if (s.ALPNProtocols !== undefined) o.ALPNProtocols = s.ALPNProtocols;
    if (s._perRequestCheckServerIdentity !== undefined) o._perRequestCheckServerIdentity = s._perRequestCheckServerIdentity;
  }
  return o;
}

// the agent's own options laid over request options (`{ ...options, ...this.options }` in addRequest / createSocket)
function withAgentOptions(options: ClientRequestArgs, ao: AgentOptions): ClientRequestArgs {
  const o = mergeRequestOptions(options, null);
  if (ao.keepAlive !== undefined) o.keepAlive = ao.keepAlive;
  if (ao.timeout !== undefined) o.timeout = ao.timeout;
  if (ao.noDelay !== undefined) o.noDelay = ao.noDelay;
  if (ao.defaultPort !== undefined) o.defaultPort = ao.defaultPort;
  if (ao.protocol !== undefined) o.protocol = ao.protocol;
  if (ao.servername !== undefined) o.servername = ao.servername;
  if (ao.ca !== undefined) o.ca = ao.ca;
  if (ao.cert !== undefined) o.cert = ao.cert;
  if (ao.key !== undefined) o.key = ao.key;
  if (ao.passphrase !== undefined) o.passphrase = ao.passphrase;
  if (ao.pfx !== undefined) o.pfx = ao.pfx;
  if (ao.ciphers !== undefined) o.ciphers = ao.ciphers;
  if (ao.sigalgs !== undefined) o.sigalgs = ao.sigalgs;
  if (ao.crl !== undefined) o.crl = ao.crl;
  if (ao.ecdhCurve !== undefined) o.ecdhCurve = ao.ecdhCurve;
  if (ao.honorCipherOrder !== undefined) o.honorCipherOrder = ao.honorCipherOrder;
  if (ao.minVersion !== undefined) o.minVersion = ao.minVersion;
  if (ao.maxVersion !== undefined) o.maxVersion = ao.maxVersion;
  if (ao.secureProtocol !== undefined) o.secureProtocol = ao.secureProtocol;
  if (ao.secureContext !== undefined) o.secureContext = ao.secureContext;
  if (ao.rejectUnauthorized !== undefined) o.rejectUnauthorized = ao.rejectUnauthorized;
  if (ao.checkServerIdentity !== undefined) o.checkServerIdentity = ao.checkServerIdentity;
  if (ao.ALPNProtocols !== undefined) o.ALPNProtocols = ao.ALPNProtocols;
  // Agent's constructor sets `this.options.path = null`
  o.path = null;
  return o;
}

function portNumber(port: number | string | null | undefined): number | undefined {
  if (port === null || port === undefined || port === "") return undefined;
  return typeof port === "number" ? port : Number(port);
}

// net.createConnection(options) with the request options (net's normalizeArgs reads port / host / path / localAddress /
// family / timeout and the Socket constructor options)
function netCreateConnection(options: ClientRequestArgs): Socket {
  const s = new Socket({ noDelay: options.noDelay, keepAlive: options.keepAlive, keepAliveInitialDelay: options.keepAliveInitialDelay });
  if (options.timeout) {
    s.setTimeout(options.timeout);
  }
  if (options.path) {
    return s.connect({ path: options.path });
  }
  return s.connect({
    port: portNumber(options.port),
    host: options.host ?? undefined,
    localAddress: options.localAddress,
    localPort: options.localPort,
    family: options.family,
  });
}

// ----- lib/_http_agent.js -----

function freeSocketErrorListener(socket: Socket): void {
  socket.destroy();
  socket.emit("agentRemove");
}

// per-socket state the original keeps in symbol-keyed expando properties
class AgentSocketState {
  onFreeError: Listener = (...a: unknown[]) => {};
  // kFreeSocketDataGuard
  guardConnect: Listener | null = null;
  guardData: Listener | null = null;
}

// tsn: the original replaces the handle's onread with freeSocketOnReadGuard (any read on an idle pooled socket destroys
//      it, before 'data' is emitted) and starts the handle reading; here the guard is a 'data' listener on the idle
//      socket (the socket stays in the flowing mode the response left it in, so the stream state is the original's)
function installFreeSocketDataGuard(socket: Socket, st: AgentSocketState): void {
  if (socket.readableLength > 0) {
    socket.destroy();
    return;
  }

  if (socket.connecting) {
    st.guardConnect = (...a: unknown[]) => {
      st.guardConnect = null;
      installFreeSocketDataGuard(socket, st);
    };
    socket.once("connect", st.guardConnect);
    return;
  }

  if (socket._handle) {
    st.guardData = (...a: unknown[]) => {
      socket.destroy();
    };
    socket.on("data", st.guardData);
  }
}

function removeFreeSocketDataGuard(socket: Socket, st: AgentSocketState): void {
  if (st.guardConnect) {
    socket.removeListener("connect", st.guardConnect);
    st.guardConnect = null;
  }
  if (st.guardData) {
    socket.removeListener("data", st.guardData);
    st.guardData = null;
  }
}

export class http_Agent extends EventEmitter {
  static defaultMaxSockets: number = Infinity;

  options: AgentOptions;
  defaultPort: number;
  protocol: string;
  requests: Record<string, ClientRequest[]>;
  sockets: Record<string, Socket[]>;
  freeSockets: Record<string, Socket[]>;
  keepAliveMsecs: number;
  keepAlive: boolean;
  maxSockets: number;
  maxFreeSockets: number;
  scheduling: string;
  maxTotalSockets: number;
  totalSocketCount: number;
  agentKeepAliveTimeoutBuffer: number;
  __socketState: Map<Socket, AgentSocketState> = new Map();

  constructor(options?: AgentOptions) {
    super();

    // tsn: `{ __proto__: null, ...options }`
    this.options = {};
    if (options) {
      this.options.keepAlive = options.keepAlive;
      this.options.keepAliveMsecs = options.keepAliveMsecs;
      this.options.maxSockets = options.maxSockets;
      this.options.maxTotalSockets = options.maxTotalSockets;
      this.options.maxFreeSockets = options.maxFreeSockets;
      this.options.scheduling = options.scheduling;
      this.options.timeout = options.timeout;
      this.options.noDelay = options.noDelay;
      this.options.defaultPort = options.defaultPort;
      this.options.protocol = options.protocol;
      this.options.agentKeepAliveTimeoutBuffer = options.agentKeepAliveTimeoutBuffer;
      this.options.maxCachedSessions = options.maxCachedSessions;
      this.options.servername = options.servername;
      this.options.ca = options.ca;
      this.options.cert = options.cert;
      this.options.key = options.key;
      this.options.passphrase = options.passphrase;
      this.options.pfx = options.pfx;
      this.options.ciphers = options.ciphers;
      this.options.sigalgs = options.sigalgs;
      this.options.crl = options.crl;
      this.options.ecdhCurve = options.ecdhCurve;
      this.options.honorCipherOrder = options.honorCipherOrder;
      this.options.minVersion = options.minVersion;
      this.options.maxVersion = options.maxVersion;
      this.options.secureProtocol = options.secureProtocol;
      this.options.secureContext = options.secureContext;
      this.options.rejectUnauthorized = options.rejectUnauthorized;
      this.options.checkServerIdentity = options.checkServerIdentity;
      this.options.ALPNProtocols = options.ALPNProtocols;
    }

    // Don't confuse net and make it think that we're connecting to a pipe
    this.defaultPort = this.options.defaultPort || 80;
    this.protocol = this.options.protocol || "http:";

    if (this.options.noDelay === undefined)
      this.options.noDelay = true;

    // tsn: `this.options.path = null` is applied where the options are merged (withAgentOptions)
    this.requests = {};
    this.sockets = {};
    this.freeSockets = {};
    this.keepAliveMsecs = this.options.keepAliveMsecs || 1000;
    this.keepAlive = this.options.keepAlive || false;
    this.maxSockets = this.options.maxSockets || http_Agent.defaultMaxSockets;
    this.maxFreeSockets = this.options.maxFreeSockets || 256;
    this.scheduling = this.options.scheduling || "lifo";
    this.maxTotalSockets = this.options.maxTotalSockets ?? 0;
    this.totalSocketCount = 0;

    const buf = this.options.agentKeepAliveTimeoutBuffer;
    this.agentKeepAliveTimeoutBuffer =
      typeof buf === "number" && buf >= 0 && Number.isFinite(buf) ? buf : 1000;

    // validateOneOf(this.scheduling, 'scheduling', ['fifo', 'lifo'])
    if (this.scheduling !== "fifo" && this.scheduling !== "lifo") {
      throw ERR_INVALID_ARG_VALUE_ONEOF("scheduling", this.scheduling, ["fifo", "lifo"]);
    }

    if (this.options.maxTotalSockets !== undefined) {
      // validateNumber(this.maxTotalSockets, 'maxTotalSockets', 1)
      if (this.maxTotalSockets < 1 || Number.isNaN(this.maxTotalSockets)) {
        throw codedRangeError("ERR_OUT_OF_RANGE",
          `The value of "maxTotalSockets" is out of range. It must be >= 1. Received ${this.maxTotalSockets}`);
      }
    } else {
      this.maxTotalSockets = Infinity;
    }

    this.on("free", (...a: unknown[]) => agentOnFree(this, a[0] as Socket, a[1] as ClientRequestArgs | undefined));
  }

  // tsn: `new agent.constructor()` (ClientRequest with `agent: false`); subclasses override it
  __newOfSameClass(): http_Agent {
    return new http_Agent(undefined);
  }

  __state(socket: Socket): AgentSocketState {
    let st = this.__socketState.get(socket);
    if (st === undefined) {
      st = new AgentSocketState();
      st.onFreeError = (...a: unknown[]) => freeSocketErrorListener(socket);
      this.__socketState.set(socket, st);
    }
    return st;
  }

  // tsn: createConnection(...args) is normalized by net._normalizeArgs; here it takes the merged options and the callback
  createConnection(options: ClientRequestArgs, cb: (err: Error | null, socket: Duplex) => void): Duplex | null | undefined {
    // tsn: no proxy config (checkShouldUseProxy is false): forward to net.createConnection
    return netCreateConnection(options);
  }

  // Get the key for a given set of request options
  getName(options?: ClientRequestArgs): string {
    const o: ClientRequestArgs = options ?? {};
    let name = o.host || "localhost";

    name += ":";
    if (o.port)
      name += o.port;

    name += ":";
    if (o.localAddress)
      name += o.localAddress;

    // Pacify parallel/test-http-agent-getname by only appending
    // the ':' when options.family is set.
    if (o.family === 4 || o.family === 6)
      name += `:${o.family}`;

    if (o.socketPath)
      name += `:${o.socketPath}`;

    return name;
  }

  // tsn: the legacy (req, host, port, localAddress) form is not supported
  addRequest(req: ClientRequest, options0: ClientRequestArgs): void {
    let options = withAgentOptions(options0, this.options);
    if (options.socketPath)
      options.path = options.socketPath;

    normalizeServerName(options, req);

    const name = this.getName(options);
    if (!this.sockets[name]) this.sockets[name] = [];

    const freeSockets = this.freeSockets[name];
    let socket: Socket | undefined = undefined;
    if (freeSockets) {
      while (freeSockets.length && freeSockets[0].destroyed) {
        freeSockets.shift();
      }
      socket = this.scheduling === "fifo" ?
        freeSockets.shift() :
        freeSockets.pop();
      if (!freeSockets.length)
        delete this.freeSockets[name];
    }

    const freeLen = freeSockets ? freeSockets.length : 0;
    const sockLen = freeLen + this.sockets[name].length;

    if (socket && options.highWaterMark != null &&
        socket.writableHighWaterMark !== options.highWaterMark) {
      (socket._writableState as WritableState).highWaterMark = options.highWaterMark;
    }

    if (socket) {
      this.reuseSocket(socket, req);
      setRequestSocket(this, req, socket);
      this.sockets[name].push(socket);
    } else if (sockLen < this.maxSockets &&
               this.totalSocketCount < this.maxTotalSockets) {
      // If we are under maxSockets create a new one.
      this.createSocket(req, options, (err: Error | null, socket: Socket | null) => {
        if (err) {
          req.onSocket(socket, err);
          return;
        }

        setRequestSocket(this, req, socket as Socket);
      });
    } else {
      // We are over limit so we'll add it to the queue.
      if (!this.requests[name]) this.requests[name] = [];

      // Used to create sockets for pending requests from different origin
      req.__kRequestOptions = options;

      this.requests[name].push(req);
    }
  }

  createSocket(req: ClientRequest, options0: ClientRequestArgs, cb: (err: Error | null, socket: Socket | null) => void): void {
    const options = withAgentOptions(options0, this.options);
    if (options.socketPath)
      options.path = options.socketPath;

    normalizeServerName(options, req);

    // Make sure per-request timeout is respected.
    const timeout = req.timeout || this.options.timeout || undefined;
    if (timeout) {
      options.timeout = timeout;
    }

    const name = this.getName(options);
    options._agentKey = name;

    // tsn: `options.encoding = null` (the socket's encoding stays unset)
    let called = false;
    const oncreate = (err: Error | null, s: Socket | null): void => {
      // once()
      if (called) return;
      called = true;
      if (err) {
        cb(err, null);
        return;
      }
      const sock = s as Socket;
      if (!this.sockets[name]) this.sockets[name] = [];
      this.sockets[name].push(sock);
      this.totalSocketCount++;
      installListeners(this, sock, options);
      cb(null, sock);
    };
    // When keepAlive is true, pass the related options to createConnection
    if (this.keepAlive) {
      options.keepAlive = this.keepAlive;
      options.keepAliveInitialDelay = this.keepAliveMsecs;
    }

    const newSocket = this.createConnection(options, (err: Error | null, socket: Duplex) => oncreate(err, socket as Socket));
    // tsn: kWaitForProxyTunnel does not occur (no proxy support)
    if (newSocket)
      oncreate(null, newSocket as Socket);
  }

  removeSocket(s: Socket, options: ClientRequestArgs | undefined): void {
    const name = this.getName(options);
    const sets: Record<string, Socket[]>[] = [this.sockets];

    // If the socket was destroyed, remove it from the free buffers too.
    if (!s.writable)
      sets.push(this.freeSockets);

    for (let sk = 0; sk < sets.length; sk++) {
      const sockets = sets[sk];
      const list = sockets[name];

      if (list) {
        const index = list.indexOf(s);
        if (index !== -1) {
          list.splice(index, 1);
          // Don't leak
          if (list.length === 0)
            delete sockets[name];
        }
      }
    }

    let req: ClientRequest | undefined = undefined;
    const pending = this.requests[name];
    if (pending && pending.length) {
      req = pending[0];
    } else {
      // TODO(rickyes): this logic will not be FIFO across origins.
      // There might be older requests in a different origin, but
      // if the origin which releases the socket has pending requests
      // that will be prioritized.
      const keys = Object.keys(this.requests);
      for (let i = 0; i < keys.length; i++) {
        const prop = keys[i];
        // Check whether this specific origin is already at maxSockets
        const ss = this.sockets[prop];
        if (ss && ss.length) break;
        req = this.requests[prop][0];
        options = req.__kRequestOptions ?? undefined;
        break;
      }
    }

    if (req && options) {
      const r = req;
      r.__kRequestOptions = null;
      // If we have pending requests and a socket gets closed make a new one
      this.createSocket(r, options, (err: Error | null, socket: Socket | null) => {
        if (err) {
          r.onSocket(null, err);
          return;
        }

        (socket as Socket).emit("free");
      });
    }

    // tsn: the per-socket state of a socket that left the agent
    if (!s.writable || s.destroyed) this.__socketState.delete(s);
  }

  keepSocketAlive(socket: Socket): boolean {
    socket.setKeepAlive(true, this.keepAliveMsecs);
    socket.unref();

    let agentTimeout = this.options.timeout || 0;
    let canKeepSocketAlive = true;

    const msg = socket._httpMessage as ClientRequest | null;
    if (msg !== null && msg.res !== null) {
      const keepAliveHint = msg.res.headers["keep-alive"];

      if (typeof keepAliveHint === "string" && keepAliveHint) {
        const m = /^timeout=(\d+)/.exec(keepAliveHint);
        const hint = m !== null ? m[1] : undefined;

        if (hint) {
          let serverHintTimeout = (Number.parseInt(hint) * 1000) - this.agentKeepAliveTimeoutBuffer;
          serverHintTimeout = serverHintTimeout > 0 ? serverHintTimeout : 0;
          if (serverHintTimeout === 0) {
            // Cannot safely reuse the socket because the server timeout is
            // too short
            canKeepSocketAlive = false;
          } else if (serverHintTimeout < agentTimeout) {
            agentTimeout = serverHintTimeout;
          }
        }
      }
    }

    if (socket.timeout !== agentTimeout) {
      socket.setTimeout(agentTimeout);
    }

    return canKeepSocketAlive;
  }

  reuseSocket(socket: Socket, req: ClientRequest): void {
    const st = this.__state(socket);
    socket.removeListener("error", st.onFreeError);
    removeFreeSocketDataGuard(socket, st);
    req.reusedSocket = true;
    socket.ref();
  }

  destroy(): void {
    const sets = [this.freeSockets, this.sockets];
    for (let s = 0; s < sets.length; s++) {
      const set = sets[s];
      const keys = Object.keys(set);
      for (let v = 0; v < keys.length; v++) {
        const setName = set[keys[v]].slice();
        for (let n = 0; n < setName.length; n++) {
          setName[n].destroy();
        }
      }
    }
  }
}

function agentOnFree(agent: http_Agent, socket: Socket, options: ClientRequestArgs | undefined): void {
  const name = agent.getName(options);

  // TODO(ronag): socket.destroy(err) might have been called
  // before coming here and have an 'error' scheduled. In the
  // case of socket.destroy() below this 'error' has no handler
  // and could cause unhandled exception.

  if (!socket.writable) {
    socket.destroy();
    return;
  }

  const requests = agent.requests[name];
  if (requests && requests.length) {
    const req = requests.shift() as ClientRequest;
    setRequestSocket(agent, req, socket);
    if (requests.length === 0) {
      delete agent.requests[name];
    }
    return;
  }

  // If there are no pending requests, then put it in
  // the freeSockets pool, but only if we're allowed to do so.
  const req = socket._httpMessage as ClientRequest | null;
  if (!req || !req.shouldKeepAlive || !agent.keepAlive) {
    socket.destroy();
    return;
  }

  const freeSockets = agent.freeSockets[name] || [];
  const freeLen = freeSockets.length;
  let count = freeLen;
  const active = agent.sockets[name];
  if (active)
    count += active.length;

  if (agent.totalSocketCount > agent.maxTotalSockets ||
      count > agent.maxSockets ||
      freeLen >= agent.maxFreeSockets ||
      !agent.keepSocketAlive(socket)) {
    socket.destroy();
    return;
  }

  agent.freeSockets[name] = freeSockets;
  socket._httpMessage = null;
  agent.removeSocket(socket, options);

  const st = agent.__state(socket);
  socket.once("error", st.onFreeError);
  installFreeSocketDataGuard(socket, st);
  freeSockets.push(socket);
}

function normalizeServerName(options: ClientRequestArgs, req: ClientRequest): void {
  if (!options.servername && options.servername !== "")
    options.servername = calculateServerName(options, req);
}

function calculateServerName(options: ClientRequestArgs, req: ClientRequest): string {
  let servername = options.host || "";
  const hostHeader = req.getHeader("host");
  if (hostHeader) {
    // validateString(hostHeader, 'options.headers.host')
    if (typeof hostHeader !== "string") {
      throw codedTypeError("ERR_INVALID_ARG_TYPE",
        `The "options.headers.host" property must be of type string. Received ${typeof hostHeader === "number" ? "type number (" + hostHeader + ")" : "an instance of Array"}`);
    }

    // abc => abc
    // abc:123 => abc
    // [::1] => ::1
    // [::1]:123 => ::1
    if (hostHeader[0] === "[") {
      const index = hostHeader.indexOf("]");
      if (index === -1) {
        // Leading '[', but no ']'. Need to do something...
        servername = hostHeader;
      } else {
        servername = hostHeader.substring(1, index);
      }
    } else {
      servername = hostHeader.split(":", 1)[0];
    }
  }
  // Don't implicitly set invalid (IP) servernames.
  if (isIP(servername))
    servername = "";
  return servername;
}

function installListeners(agent: http_Agent, s: Socket, options: ClientRequestArgs): void {
  const onFree: Listener = (...a: unknown[]) => {
    agent.emit("free", s, options);
  };
  s.on("free", onFree);

  const onClose: Listener = (...a: unknown[]) => {
    // This is the only place where sockets get removed from the Agent.
    // If you want to remove a socket from the pool, just close it.
    // All socket errors end in a close event anyway.
    agent.totalSocketCount--;
    agent.removeSocket(s, options);
  };
  s.on("close", onClose);

  const onTimeout: Listener = (...a: unknown[]) => {
    // Destroy if in free list.
    // TODO(ronag): Always destroy, even if not in free list.
    const sockets = agent.freeSockets;
    if (Object.keys(sockets).some((name) => sockets[name].includes(s))) {
      s.destroy();
    }
  };
  s.on("timeout", onTimeout);

  let onRemove: Listener = (...a: unknown[]) => {};
  onRemove = (...a: unknown[]) => {
    // We need this function for cases like HTTP 'upgrade'
    // (defined by WebSockets) where we need to remove a socket from the
    // pool because it'll be locked up indefinitely
    agent.totalSocketCount--;
    agent.removeSocket(s, options);
    s.removeListener("close", onClose);
    s.removeListener("free", onFree);
    s.removeListener("timeout", onTimeout);
    s.removeListener("agentRemove", onRemove);
  };
  s.on("agentRemove", onRemove);
}

function setRequestSocket(agent: http_Agent, req: ClientRequest, socket: Socket): void {
  req.onSocket(socket, undefined);
  const agentTimeout = agent.options.timeout || 0;
  if (req.timeout === undefined || req.timeout === agentTimeout) {
    return;
  }
  socket.setTimeout(req.timeout);
}

// http.globalAgent (getGlobalAgent without the env proxy)
export const globalAgent: http_Agent = new http_Agent({ keepAlive: true, scheduling: "lifo", timeout: 5000 });

// ----- lib/_http_client.js -----

const INVALID_PATH_REGEX = /[^!-ÿ]/;

function isHeaderArray(h: OutgoingHttpHeaders | readonly string[] | undefined): h is readonly string[] {
  return Array.isArray(h);
}

function validateHost(host: string | null | undefined, name: string): string | null | undefined {
  // tsn: the type check (ERR_INVALID_ARG_TYPE for a non-string) is done by the compiler
  return host;
}

// the request's socket listeners (see the header of this section)
class ClientListeners {
  onData: Listener = (...a: unknown[]) => {};
  onEnd: Listener = (...a: unknown[]) => {};
  onClose: Listener = (...a: unknown[]) => {};
  onError: Listener = (...a: unknown[]) => {};
  onDrain: Listener = (...a: unknown[]) => {};
  onResponseTimeout: Listener = (...a: unknown[]) => {};
  onRequestTimeout: Listener = (...a: unknown[]) => {};
}

export class ClientRequest extends OutgoingMessage {
  agent: http_Agent | undefined;
  socketPath: string | undefined;
  timeout: number | undefined;
  method: string;
  maxHeaderSize: number | undefined;
  insecureHTTPParser: boolean | undefined;
  httpValidation: string | undefined;
  joinDuplicateHeaders: boolean | undefined;
  __kPath: string;
  _ended: boolean;
  res: IncomingMessage | null;
  aborted: boolean;
  timeoutCb: Listener | null;
  upgradeOrConnect: boolean;
  parser: HTTPParser | null;
  maxHeadersCount: number | null;
  reusedSocket: boolean;
  host: string;
  protocol: string;
  __kError: Error | null | undefined = undefined;
  __kRequestOptions: ClientRequestArgs | null = null;
  __l: ClientListeners;

  // tsn: ClientRequest(input, options, cb) normalizes its arguments; the entry points (http.request / get in
  //      lib/node/http.ts) pass the merged options
  constructor(options: ClientRequestArgs, cb?: (res: IncomingMessage) => void) {
    super(undefined);

    // Propagate the user's highWaterMark to OutgoingMessage so that
    // _writeRaw() uses the correct threshold for writes buffered before
    // the socket connects (Path B).  Without this, the OutgoingMessage
    // defaults to 64 KB regardless of what the caller requested.
    if (options.highWaterMark != null) {
      this.__kHighWaterMark = options.highWaterMark;
    }

    let agent: http_Agent | undefined = undefined;
    const defaultAgent = options._defaultAgent || globalAgent;
    const optAgent = options.agent;
    if (optAgent === false) {
      // tsn: `new defaultAgent.constructor()`
      agent = defaultAgent.__newOfSameClass();
    } else if (optAgent === null || optAgent === undefined) {
      if (typeof options.createConnection !== "function") {
        agent = defaultAgent;
      }
      // Explicitly pass through this statement as agent will not be used
      // when createConnection is provided.
    } else if (optAgent === true) {
      // tsn: `agent: true` has no addRequest: ERR_INVALID_ARG_TYPE
      throw codedTypeError("ERR_INVALID_ARG_TYPE",
        "The \"options.agent\" property must be one of Agent-like Object, undefined, or false. Received type boolean (true)");
    } else {
      agent = optAgent;
    }
    this.agent = agent;

    const protocol = options.protocol || defaultAgent.protocol;
    let expectedProtocol = defaultAgent.protocol;
    if (this.agent?.protocol)
      expectedProtocol = this.agent.protocol;

    if (options.path) {
      const path = String(options.path);
      if (INVALID_PATH_REGEX.test(path)) {
        throw ERR_UNESCAPED_CHARACTERS("Request path");
      }
    }

    if (protocol !== expectedProtocol) {
      throw ERR_INVALID_PROTOCOL(protocol, expectedProtocol);
    }

    const defaultPort = portNumber(options.defaultPort) ||
                      (this.agent?.defaultPort);

    // tsn: `{ __proto__: null, ...options }`
    const optsWithoutSignal = mergeRequestOptions(options, null);

    const port = portNumber(options.port) || defaultPort || 80;
    optsWithoutSignal.port = port;
    const host = validateHost(options.hostname, "hostname") ||
                 validateHost(options.host, "host") || "localhost";
    optsWithoutSignal.host = host;

    const setHost = options.setHost !== undefined ?
      Boolean(options.setHost) :
      options.setDefaultHeaders !== false;

    this._removedConnection = options.setDefaultHeaders === false;
    this._removedContLen = options.setDefaultHeaders === false;
    this._removedTE = options.setDefaultHeaders === false;

    this.socketPath = options.socketPath;

    this.timeout = undefined;
    if (options.timeout !== undefined)
      this.timeout = getTimerDuration(options.timeout, "timeout");

    // tsn: the `signal` option is not supported (it is not in ClientRequestArgs)
    let method = options.method;

    if (method) {
      if (!_checkIsHttpToken(method)) {
        throw ERR_INVALID_HTTP_TOKEN("Method", method);
      }
      method = this.method = method.toUpperCase();
    } else {
      method = this.method = "GET";
    }

    const maxHeaderSize = options.maxHeaderSize;
    if (maxHeaderSize !== undefined) {
      // validateInteger(maxHeaderSize, 'maxHeaderSize', 0)
      if (!Number.isInteger(maxHeaderSize) || maxHeaderSize < 0) {
        throw codedRangeError("ERR_OUT_OF_RANGE",
          `The value of "maxHeaderSize" is out of range. It must be >= 0 && <= 9007199254740991. Received ${maxHeaderSize}`);
      }
    }
    this.maxHeaderSize = maxHeaderSize;

    const insecureHTTPParser = options.insecureHTTPParser;
    this.insecureHTTPParser = insecureHTTPParser;

    const httpValidation = options.httpValidation;
    if (httpValidation !== undefined) {
      if (httpValidation !== "strict" && httpValidation !== "relaxed" && httpValidation !== "insecure") {
        throw ERR_INVALID_ARG_VALUE_ONEOF("options.httpValidation", httpValidation, ["strict", "relaxed", "insecure"]);
      }
      if (insecureHTTPParser !== undefined) {
        throw codedTypeError("ERR_INVALID_ARG_VALUE",
          `The property 'options.httpValidation' cannot be used together with options.insecureHTTPParser. Received '${httpValidation}'`);
      }
    }

    this.httpValidation = httpValidation;

    this.joinDuplicateHeaders = options.joinDuplicateHeaders;

    this.__kPath = options.path || "/";
    if (cb) {
      this.once("response", (...a: unknown[]) => cb(a[0] as IncomingMessage));
    }

    if (method === "GET" ||
        method === "HEAD" ||
        method === "DELETE" ||
        method === "OPTIONS" ||
        method === "TRACE" ||
        method === "CONNECT") {
      this.useChunkedEncodingByDefault = false;
    } else {
      this.useChunkedEncodingByDefault = true;
    }

    this._ended = false;
    this.res = null;
    this.aborted = false;
    this.timeoutCb = null;
    this.upgradeOrConnect = false;
    this.parser = null;
    this.maxHeadersCount = null;
    this.reusedSocket = false;
    this.host = host;
    this.protocol = protocol;
    this.__l = new ClientListeners();
    const l = this.__l;
    l.onData = (...a: unknown[]) => clientSocketOnData(this, a[0] as Buffer);
    l.onEnd = (...a: unknown[]) => clientSocketOnEnd(this);
    l.onClose = (...a: unknown[]) => socketCloseListener(this);
    l.onDrain = (...a: unknown[]) => ondrain(this);
    l.onResponseTimeout = (...a: unknown[]) => responseOnTimeout(this);
    l.onRequestTimeout = (...a: unknown[]) => emitRequestTimeout(this);

    if (this.agent) {
      // If there is an agent we should default to Connection:keep-alive,
      // but only if the Agent will actually reuse the connection!
      // If it's not a keepAlive agent, and the maxSockets==Infinity, then
      // there's never a case where this socket will actually be reused
      if (!this.agent.keepAlive && !Number.isFinite(this.agent.maxSockets)) {
        this._last = true;
        this.shouldKeepAlive = false;
      } else {
        this._last = false;
        this.shouldKeepAlive = true;
      }
    }

    let hostHeaderFromOptions = host;
    // For the Host header, ensure that IPv6 addresses are enclosed
    // in square brackets, as defined by URI formatting
    // https://tools.ietf.org/html/rfc3986#section-3.2.2
    const posColon = hostHeaderFromOptions.indexOf(":");
    if (posColon !== -1 &&
        hostHeaderFromOptions.includes(":", posColon + 1) &&
        hostHeaderFromOptions.charCodeAt(0) !== 91/* '[' */) {
      hostHeaderFromOptions = `[${hostHeaderFromOptions}]`;
    }

    if (port && +port !== defaultPort) {
      hostHeaderFromOptions += ":" + port;
    }

    const headers = options.headers;
    if (!isHeaderArray(headers)) {
      if (headers) {
        const keys = Object.keys(headers);
        // Retain for(;;) loop for performance reasons
        // Refs: https://github.com/nodejs/node/pull/30958
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i];
          this.__setHeader(key, headers[key]);
        }
      }

      if (host && !this.getHeader("host") && setHost) {
        this.setHeader("Host", hostHeaderFromOptions);
      }

      if (options.auth && !this.getHeader("Authorization")) {
        this.setHeader("Authorization", "Basic " +
                       Buffer.from(options.auth).toString("base64"));
      }

      if (this.getHeader("expect")) {
        if (this._header) {
          throw ERR_HTTP_HEADERS_SENT("render");
        }

        this._storeHeader(this.method + " " + this.path + " HTTP/1.1\r\n",
                          this.__kOutHeaders, null, null);
      }
    } else {
      this._storeHeader(this.method + " " + this.path + " HTTP/1.1\r\n",
                        null, headers.slice(), null);
    }

    this.__kUniqueHeaders = parseUniqueHeadersOption(options.uniqueHeaders);

    // initiate connection
    if (this.agent) {
      this.agent.addRequest(this, optsWithoutSignal);
    } else {
      // No agent, default to Connection:close.
      this._last = true;
      this.shouldKeepAlive = false;
      let opts = optsWithoutSignal;
      if (opts.path || opts.socketPath) {
        opts = mergeRequestOptions(optsWithoutSignal, null);
        if (opts.socketPath) {
          opts.path = opts.socketPath;
        } else if (opts.path) {
          opts.path = undefined;
        }
      }
      const createConnection = opts.createConnection;
      if (typeof createConnection === "function") {
        let called = false;
        const oncreate = (err: Error | null, socket: Socket | null): void => {
          // once()
          if (called) return;
          called = true;
          if (err) {
            const e = err;
            process.nextTick(() => this.emit("error", e));
          } else {
            this.onSocket(socket, undefined);
          }
        };

        try {
          // tsn: the original accepts any Duplex; the request machinery here needs a net.Socket (or a subclass)
          const newSocket = createConnection(opts, (err: Error | null, socket: Duplex) => oncreate(err, socket as Socket));
          if (newSocket) {
            oncreate(null, newSocket as Socket);
          }
        } catch (err) {
          oncreate(err as Error, null);
        }
      } else {
        this.onSocket(netCreateConnection(opts), undefined);
      }
    }
  }

  get path(): string {
    return this.__kPath;
  }
  set path(value: string) {
    const path = String(value);
    if (INVALID_PATH_REGEX.test(path)) {
      throw ERR_UNESCAPED_CHARACTERS("Request path");
    }
    this.__kPath = path;
  }

  // OutgoingMessage's `this.agent` test in _storeHeader
  __hasAgent(): boolean {
    return this.agent !== undefined;
  }

  _implicitHeader(): void {
    if (this._header) {
      throw ERR_HTTP_HEADERS_SENT("render");
    }
    this._storeHeader(this.method + " " + this.path + " HTTP/1.1\r\n",
                      this.__kOutHeaders, null, null);
  }

  abort(): void {
    if (this.aborted) {
      return;
    }
    this.aborted = true;
    process.nextTick(emitAbortNT, this);
    this.destroy();
  }

  destroy(err?: Error | null): ClientRequest {
    if (this.destroyed) {
      return this;
    }
    this.destroyed = true;

    // If we're aborting, we don't care about any more response data.
    if (this.res) {
      this.res._dump();
    }

    this.__kError = err;
    this.socket?.destroy(err ?? undefined);

    return this;
  }

  onSocket(socket: Socket | null, err: Error | undefined): void {
    // Attach the error listener synchronously so that any errors emitted on
    // the socket before onSocketNT runs (e.g. from a blocklist check or other
    // next-tick error) are forwarded to the request and can be caught by the
    // user's error handler. socketErrorListener requires socket._httpMessage
    // to be set so we set it here too.
    if (socket && !err) {
      socket._httpMessage = this;
      // tsn: socketErrorListener's `this` (the socket)
      const s = socket;
      this.__l.onError = (...a: unknown[]) => socketErrorListener(this, s, a[0] as Error);
      socket.on("error", this.__l.onError);
    }
    process.nextTick(onSocketNT, this, socket, err);
  }

  // tsn: _deferToConnect(method, args) with ReflectApply on a socket method by name: one closure per caller
  _deferToConnect(callSocketMethod: () => void): void {
    // This function is for calls that need to happen once the socket is
    // assigned to this request and writable. It's an important promisy
    // thing for all the socket calls that happen either now
    // (when a socket is assigned) or in the future (when a socket gets
    // assigned out of the pool and is eventually writable).

    const onSocket = (): void => {
      const socket = this.socket as Socket;
      if (socket.writable) {
        callSocketMethod();
      } else {
        socket.once("connect", (...a: unknown[]) => callSocketMethod());
      }
    };

    if (!this.socket) {
      this.once("socket", (...a: unknown[]) => onSocket());
    } else {
      onSocket();
    }
  }

  setTimeout(msecs: number, callback?: () => void): ClientRequest {
    if (this._ended) {
      return this;
    }

    listenSocketTimeout(this);
    msecs = getTimerDuration(msecs, "msecs");
    if (callback) this.once("timeout", (...a: unknown[]) => callback());

    if (this.socket) {
      setSocketTimeout(this.socket, msecs);
    } else {
      this.once("socket", (...a: unknown[]) => setSocketTimeout(a[0] as Socket, msecs));
    }

    return this;
  }

  setNoDelay(noDelay?: boolean): void {
    this._deferToConnect(() => { (this.socket as Socket).setNoDelay(noDelay); });
  }

  setSocketKeepAlive(enable?: boolean, initialDelay?: number): void {
    this._deferToConnect(() => { (this.socket as Socket).setKeepAlive(enable, initialDelay); });
  }

  clearTimeout(cb?: () => void): void {
    this.setTimeout(0, cb);
  }
}

function emitAbortNT(req: ClientRequest): void {
  req.emit("abort");
}

function ondrain(req0: ClientRequest): void {
  const socket = req0.socket;
  const msg = socket !== null ? socket._httpMessage as OutgoingMessage | null : null;
  if (msg && !msg.finished && msg.__kNeedDrain) {
    msg.__kNeedDrain = false;
    msg.emit("drain");
  }
}

function socketCloseListener(req: ClientRequest): void {
  // tsn: `socket = this`, `req = socket._httpMessage`: the request that installed the listener
  const socket = req.socket as Socket;

  // NOTE: It's important to get parser here, because it could be freed by
  // the `socketOnData`.
  const parser = socket.parser as HTTPParser | null;
  const res = req.res;

  req.destroyed = true;
  if (res) {
    // Socket closed before we emitted 'end' below.
    if (!res.complete) {
      res.destroy(new ConnResetException("aborted"));
    }
    req._closed = true;
    req.emit("close");
    if (!res.aborted && res.readable) {
      res.push(null);
    }
  } else {
    if (!socket._hadError) {
      // This socket error fired before we started to
      // receive a response. The error needs to
      // fire on the request.
      socket._hadError = true;
      req.emit("error", new ConnResetException("socket hang up"));
    }
    req._closed = true;
    req.emit("close");
  }

  // Too bad.  That output wasn't getting written.
  // This is pretty terrible that it doesn't raise an error.
  // Fixed better in v0.10
  if (req.outputData)
    req.outputData.length = 0;

  if (parser) {
    parser.finish();
    freeParser(parser, null, socket);
  }
}

function socketErrorListener(req0: ClientRequest, socket: Socket, err: Error): void {
  const req = socket._httpMessage as ClientRequest | null;

  if (req) {
    // For Safety. Some additional errors might fire later on
    // and we need to make sure we don't double-fire the error event.
    socket._hadError = true;
    req.emit("error", err);
  }

  const parser = socket.parser as HTTPParser | null;
  if (parser) {
    parser.finish();
    freeParser(parser, null, socket);
  }

  // Ensure that no further data will come out of the socket
  socket.removeListener("data", req0.__l.onData);
  socket.removeListener("end", req0.__l.onEnd);
  socket.destroy();
}

function clientSocketOnEnd(req: ClientRequest): void {
  const socket = req.socket as Socket;
  const parser = socket.parser as HTTPParser | null;

  if (!req.res && !socket._hadError) {
    // If we don't have a response then we know that the socket
    // ended prematurely and we need to emit an error on the request.
    socket._hadError = true;
    req.emit("error", new ConnResetException("socket hang up"));
  }
  if (parser) {
    parser.finish();
    freeParser(parser, null, socket);
  }
  socket.destroy();
}

function clientSocketOnData(req: ClientRequest, d: Buffer): void {
  const socket = req.socket as Socket;
  const parser = socket.parser as HTTPParser;

  const ret = parser.execute(d);
  if (ret instanceof HTTPParserError) {
    prepareError(ret, parser, d);
    freeParser(parser, null, socket);
    socket.removeListener("data", req.__l.onData);
    socket.removeListener("end", req.__l.onEnd);
    socket.destroy();
    socket._hadError = true;
    req.emit("error", ret);
  } else if (parser.incoming?.upgrade) {
    // Upgrade (if status code 101) or CONNECT
    const bytesParsed = ret as number;
    const res = parser.incoming;
    req.res = res;

    socket.removeListener("data", req.__l.onData);
    socket.removeListener("end", req.__l.onEnd);
    socket.removeListener("drain", req.__l.onDrain);

    if (req.timeoutCb) socket.removeListener("timeout", req.timeoutCb);
    socket.removeListener("timeout", req.__l.onResponseTimeout);

    parser.finish();
    freeParser(parser, null, socket);

    const bodyHead = d.slice(bytesParsed, d.length);

    const eventName = req.method === "CONNECT" ? "connect" : "upgrade";
    if (req.listenerCount(eventName) > 0) {
      req.upgradeOrConnect = true;

      // detach the socket
      socket.emit("agentRemove");
      socket.removeListener("close", req.__l.onClose);
      socket.removeListener("error", req.__l.onError);

      socket._httpMessage = null;
      socket.readableFlowing = null;

      req.emit(eventName, res, socket, bodyHead);
      req.destroyed = true;
      req._closed = true;
      req.emit("close");
    } else {
      // Requested Upgrade or used CONNECT method, but have no handler.
      socket.destroy();
    }
  } else if (parser.incoming?.complete &&
             // When the status code is informational (100, 102-199),
             // the server will send a final response after this client
             // sends a request body, so we must not free the parser.
             // 101 (Switching Protocols) and all other status codes
             // should be processed normally.
             !statusIsInformational(parser.incoming.statusCode ?? 0)) {
    socket.removeListener("data", req.__l.onData);
    socket.removeListener("end", req.__l.onEnd);
    socket.removeListener("drain", req.__l.onDrain);
    freeParser(parser, null, socket);
  }
}

function statusIsInformational(status: number): boolean {
  // 100 (Continue)    RFC7231 Section 6.2.1
  // 102 (Processing)  RFC2518
  // 103 (Early Hints) RFC8297
  // 104-199 (Unassigned)
  return (status < 200 && status >= 100 && status !== 101);
}

// client
function parserOnIncomingClient(parser: HTTPParser, res: IncomingMessage, shouldKeepAlive: boolean): number {
  const socket = parser.socket as Socket;
  const req = socket._httpMessage as ClientRequest;

  if (req.res) {
    // We already have a response object, this means the server
    // sent a double response.
    socket.destroy();
    if (socket.parser) {
      // https://github.com/nodejs/node/issues/60025
      // Now, parser.incoming is pointed to the new IncomingMessage,
      // we need to rewrite it to the first one and skip all the pending IncomingMessage
      const p = socket.parser as HTTPParser;
      p.incoming = req.res;
      req.res.__kSkipPendingData = true;
    }
    return 0;
  }
  req.res = res;

  // Skip body and treat as Upgrade.
  if (res.upgrade)
    return 2;

  // Responses to CONNECT request is handled as Upgrade.
  const method = req.method;
  if (method === "CONNECT") {
    res.upgrade = true;
    return 2;  // Skip body and treat as Upgrade.
  }

  if (statusIsInformational(res.statusCode ?? 0)) {
    // Restart the parser, as this is a 1xx informational message.
    req.res = null; // Clear res so that we don't hit double-responses.
    // Maintain compatibility by sending 100-specific events
    if (res.statusCode === 100) {
      req.emit("continue");
    }
    // Send information events to all 1xx responses except 101 Upgrade.
    req.emit("information", new InformationEvent(res));

    return 1;  // Skip body but don't treat as Upgrade.
  }

  if (req.shouldKeepAlive && !shouldKeepAlive && !req.upgradeOrConnect) {
    // Server MUST respond with Connection:keep-alive for us to enable it.
    // If we've been upgraded (via WebSockets) we also shouldn't try to
    // keep the connection open.
    req.shouldKeepAlive = false;
  }

  req.res = res;
  res.req = req;

  // Add our listener first, so that we guarantee socket cleanup
  res.on("end", (...a: unknown[]) => responseOnEnd(res));
  req.on("finish", (...a: unknown[]) => requestOnFinish(req));
  socket.on("timeout", req.__l.onResponseTimeout);

  // If the user did not listen for the 'response' event, then they
  // can't possibly read the data, so we ._dump() it into the void
  // so that the socket doesn't hang there in a paused state.
  if (req.aborted || !req.emit("response", res))
    res._dump();

  if (method === "HEAD")
    return 1;  // Skip body but don't treat as Upgrade.

  if (res.statusCode === 304) {
    res.complete = true;
    return 1; // Skip body as there won't be any
  }

  return 0;  // No special treatment.
}

// the 'information' event's argument
export class InformationEvent {
  statusCode: number;
  statusMessage: string;
  httpVersion: string;
  httpVersionMajor: number;
  httpVersionMinor: number;
  headers: IncomingHttpHeaders;
  rawHeaders: string[];
  constructor(res: IncomingMessage) {
    this.statusCode = res.statusCode ?? 0;
    this.statusMessage = res.statusMessage ?? "";
    this.httpVersion = res.httpVersion ?? "";
    this.httpVersionMajor = res.httpVersionMajor ?? 0;
    this.httpVersionMinor = res.httpVersionMinor ?? 0;
    this.headers = res.headers;
    this.rawHeaders = res.rawHeaders;
  }
}

// client
function responseKeepAlive(req: ClientRequest): void {
  const socket = req.socket as Socket;

  if (req.timeoutCb) {
    socket.setTimeout(0);
    socket.removeListener("timeout", req.timeoutCb);
    req.timeoutCb = null;
  }
  socket.removeListener("close", req.__l.onClose);
  socket.removeListener("error", req.__l.onError);
  socket.removeListener("data", req.__l.onData);
  socket.removeListener("end", req.__l.onEnd);

  // TODO(ronag): Between here and emitFreeNT the socket
  // has no 'error' handler.

  // Mark this socket as available, AFTER user-added end
  // handlers have a chance to run.
  process.nextTick(emitFreeNT, req);

  req.destroyed = true;
  if (req.res) {
    // Detach socket from IncomingMessage to avoid destroying the freed
    // socket in IncomingMessage.destroy().
    req.res.socket = null;
  }
}

function responseOnEnd(res: IncomingMessage): void {
  const req = res.req as ClientRequest;
  const socket = req.socket;

  // tsn: this[kDetachAbortSignal]() (no AbortSignal support)

  if (socket) {
    if (req.timeoutCb) socket.removeListener("timeout", req.__l.onRequestTimeout);
    socket.removeListener("timeout", req.__l.onResponseTimeout);
  }

  req._ended = true;

  if (!req.shouldKeepAlive) {
    const s = socket as Socket;
    if (s.writable) {
      s.destroySoon();
    }
  } else if (req.writableFinished && !res.aborted) {
    // We can assume `req.finished` means all data has been written since:
    // - `'responseOnEnd'` means we have been assigned a socket.
    // - when we have a socket we write directly to it without buffering.
    // - `req.finished` means `end()` has been called and no further data.
    //   can be written
    // In addition, `req.writableFinished` means all data written has been
    // accepted by the kernel. (i.e. the `req.socket` is drained).Without
    // this constraint, we may assign a non drained socket to a request.
    responseKeepAlive(req);
  }
}

function responseOnTimeout(req0: ClientRequest): void {
  const socket = req0.socket;
  const req = socket !== null ? socket._httpMessage as ClientRequest | null : null;
  if (!req) return;
  const res = req.res;
  if (!res) return;
  res.emit("timeout");
}

// This function is necessary in the case where we receive the entire response
// from the server before we finish sending out the request.
function requestOnFinish(req: ClientRequest): void {
  // If the response ends before this request finishes writing, `responseOnEnd()`
  // already released the socket. When `finish` fires later, that socket may
  // belong to a different request, so only call `responseKeepAlive()` when the
  // original request is still alive (`!req.destroyed`).
  if (req.shouldKeepAlive && req._ended && !req.destroyed)
    responseKeepAlive(req);
}

function emitFreeNT(req: ClientRequest): void {
  req._closed = true;
  req.emit("close");
  if (req.socket) {
    req.socket.emit("free");
  }
}

function tickOnSocket(req: ClientRequest, socket: Socket): void {
  const parser = newParser();
  req.socket = socket;
  const lenientFlags = calculateLenientFlags(req.httpValidation, req.insecureHTTPParser);
  parser.initialize(HTTPParser.RESPONSE,
                    req.maxHeaderSize || 0,
                    lenientFlags);
  parser.socket = socket;
  parser.outgoing = req;
  req.parser = parser;

  socket.parser = parser;
  socket._httpMessage = req;

  // Propagate headers limit from request object to parser
  if (typeof req.maxHeadersCount === "number") {
    parser.maxHeaderPairs = req.maxHeadersCount << 1;
  }

  parser.joinDuplicateHeaders = req.joinDuplicateHeaders ?? null;

  parser.onIncoming = (res: IncomingMessage, shouldKeepAlive: boolean, _hasHost: boolean, _hasExpect: boolean) =>
    parserOnIncomingClient(parser, res, shouldKeepAlive);
  socket.on("data", req.__l.onData);
  socket.on("end", req.__l.onEnd);
  socket.on("close", req.__l.onClose);
  socket.on("drain", req.__l.onDrain);

  if (
    req.timeout !== undefined ||
    (req.agent?.options?.timeout)
  ) {
    listenSocketTimeout(req);
  }
  req.emit("socket", socket);
}

function emitRequestTimeout(req0: ClientRequest): void {
  const socket = req0.socket;
  const req = socket !== null ? socket._httpMessage as ClientRequest | null : null;
  if (req) {
    req.emit("timeout");
  }
}

function listenSocketTimeout(req: ClientRequest): void {
  if (req.timeoutCb) {
    return;
  }
  // Set timeoutCb so it will get cleaned up on request end.
  req.timeoutCb = req.__l.onRequestTimeout;
  // Delegate socket timeout event.
  if (req.socket) {
    req.socket.once("timeout", req.__l.onRequestTimeout);
  } else {
    req.on("socket", (...a: unknown[]) => {
      (a[0] as Socket).once("timeout", req.__l.onRequestTimeout);
    });
  }
}

function onSocketNT(req: ClientRequest, socket: Socket | null, err: Error | undefined): void {
  if (req.destroyed || err) {
    req.destroyed = true;

    const _destroy = (req: ClientRequest, err: Error | null | undefined): void => {
      if (!req.aborted && !err) {
        err = new ConnResetException("socket hang up");
      }
      // ERR_PROXY_TUNNEL is handled by the proxying logic.
      // Skip if the error was already emitted by the early socketErrorListener.
      if (err && (err as Error & { code?: string }).code !== "ERR_PROXY_TUNNEL" &&
          !(socket !== null && socket._hadError)) {
        req.emit("error", err);
      }
      req._closed = true;
      req.emit("close");
    };

    if (socket) {
      if (!err && req.agent && !socket.destroyed) {
        socket.emit("free");
        socket.removeListener("error", req.__l.onError);
      } else {
        __eos(socket.destroy(err || req.__kError || undefined), null, (er?: Error | null) => {
          if ((er as (Error & { code?: string }) | null | undefined)?.code === "ERR_STREAM_PREMATURE_CLOSE") {
            er = null;
          }
          _destroy(req, er || err);
        });
        return;
      }
    }

    _destroy(req, err || req.__kError);
  } else {
    tickOnSocket(req, socket as Socket);
    req._flush();
  }
}

function setSocketTimeout(sock: Socket, msecs: number): void {
  if (sock.connecting) {
    sock.once("connect", (...a: unknown[]) => {
      sock.setTimeout(msecs);
    });
  } else {
    sock.setTimeout(msecs);
  }
}
