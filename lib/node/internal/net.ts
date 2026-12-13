// Node's net module (Socket, Server), ported from Node v24.21.0 lib/net.js and the parts of
// lib/internal/stream_base_commons.js it uses (onStreamRead, writeGeneric / writevGeneric, setStreamTimeout).
// https://github.com/nodejs/node/tree/v24.21.0 — MIT license (Copyright Joyent, Inc. and other Node contributors).
//
// Porting rules as in lib/classes/stream.ts: logic, functions and state correspond one-to-one to the original (names and
// comments kept), only constructs tsn cannot compile are rewritten, each marked `// tsn:`. Socket extends the ported
// Duplex (internal/streams.ts). v2: copied from v1's lib/classes/net.ts; the handle's natives are rt/tsn2_net.h and the
// loop's fd watchers (rt/tsn2_fdio.h); errors are plain Errors with Node's properties.
//
// The last section, `TCP`, is not ported: it stands in for Node's C++ tcp_wrap / pipe_wrap / stream_wrap (the "handle"),
// with the same methods net.js calls (readStart / readStop / writeBuffer / writev / shutdown / close / connect / bind /
// listen / getsockname / getpeername / setNoDelay / setKeepAlive / ref / unref) on rt/tsn2_net.h natives, using the event
// loop's descriptor polling (rt/tsn2_fdio.h) instead of libuv.
//
// Rewrites that apply throughout:
//   - tsn: symbol-keyed fields (`this[kHandle]`, `self[kSetNoDelay]`, `handle[owner_symbol]`) are plain fields
//     (`__kHandle`, `__kSetNoDelay`, `handle.owner`).
//   - tsn: the async_hooks / diagnostics_channel / perf_hooks / cluster / BlockList / BoundSocket / worker transfer
//     parts are dropped (async ids, `netClientSocketChannel.publish`, `startPerf`, `listenInCluster` always takes the
//     primary path, ...).
//   - tsn: `debug(...)` calls are dropped.
//   - argument normalization (`normalizeArgs`) is in net.ts.
import { EventEmitter } from "../events.ts";
import { codedError, codedTypeError, codedRangeError, invalidArgType, describeReceived } from "./errors.ts";
import { Duplex, ReadableState, Stream, __getDefaultHighWaterMark } from "./streams.ts";
import type { DuplexOptions, StreamCallback, WritevChunk } from "./streams.ts";
import { Buffer } from "../buffer.ts";
import { UnrefTimer } from "./unref_timer.ts";

type Listener = (...args: any[]) => void;
declare function __tsn2_tcp_connect(host: string, port: number): number;
declare function __tsn2_unix_connect(path: string): number;
declare function __tsn2_tcp_listen(host: string, port: number, backlog: number): number;
declare function __tsn2_unix_listen(path: string, backlog: number): number;
declare function __tsn2_sock_accept(fd: number): number;
declare function __tsn2_sock_check(fd: number): number;
declare function __tsn2_fd_read_nb(fd: number, view: unknown, off: number, len: number): number;
declare function __tsn2_sock_write(fd: number, view: unknown, off: number, len: number): number;
declare function __tsn2_fd_close(fd: number): number;
declare function __tsn2_sock_shutdown(fd: number, how: number): number;
declare function __tsn2_sock_addr(fd: number, what: number): string[];
declare function __tsn2_getaddrinfo(host: string, port: number, family?: number): unknown[];
declare function __tsn2_sock_set_linger0(fd: number): number;
declare function __tsn2_sock_set_nodelay(fd: number, on: boolean): number;
declare function __tsn2_sock_set_keepalive(fd: number, on: boolean, delay: number): number;
declare function __tsn2_io_watch(fd: number, events: number, cb: (events: number) => void): number;
declare function __tsn2_actx_get(): unknown;
declare function __tsn2_actx_set(ctx: unknown): unknown;
declare function __tsn2_io_modify(h: number, events: number): void;
declare function __tsn2_io_unwatch(h: number): void;
declare function __tsn2_io_ref(h: number, ref: boolean): void;
declare function __tsn2_errname(no: number): string;
declare function __tsn2_errmsg(no: number): string;
declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_fs_unlink(path: string): void;
declare function __tsn2_close_cb(cb: () => void): void;
declare function __tsn2_guess_handle(fd: number): number;
declare function __tsn2_set_blocking(fd: number, on: boolean): number;
declare function __tsn2_stdio_write(fd: number, view: unknown): number;
declare function __tsn2_bytes_copy(dst: unknown, dstStart: number, src: unknown, srcStart: number, srcEnd: number): number;

// Node's ErrnoException / ExceptionWithHostPort / DNSException: Errors with errno, code, syscall (address, port, hostname)
export type ErrnoException = Error & {
  errno?: number;
  code?: string;
  syscall?: string;
  address?: string;
  port?: number;
  hostname?: string;
  localAddress?: string;
  localPort?: number;
};
type HostPortException = ErrnoException;
function newErrno(message: string, err: number, code: string, syscall: string): ErrnoException {
  const e = new Error(message) as ErrnoException;
  e.errno = err;
  e.code = code;
  e.syscall = syscall;
  return e;
}

// ---------------------------------------------------------------------------------------------------------------
// internal/errors (the net error constructors; messages identical to Node's)
// ---------------------------------------------------------------------------------------------------------------

declare function __tsn2_uname(): string[];
const isDarwin = __tsn2_uname()[0] === "Darwin";
// libuv error numbers are negative errnos (UV_EOF and the getaddrinfo ones are libuv's own)
const UV_EOF = -4095;
const UV_EINVAL = -22;
const UV_EADDRINUSE = isDarwin ? -48 : -98;
const UV_ENOTCONN = isDarwin ? -57 : -107;
const UV_ECANCELED = isDarwin ? -89 : -125;
const UV_ETIMEDOUT = isDarwin ? -60 : -110;
const UV_EBADF = -9;

function uvCode(err: number): string {
  if (err === UV_EOF) return "EOF";
  if (err === -3008 || err === -3007) return "ENOTFOUND";
  if (err <= -3000) return __tsn2_errname(err); // libuv's getaddrinfo codes (EAI_AGAIN, ...)
  return __tsn2_errname(-err);
}

// new ErrnoException(err, syscall[, original]): message "syscall CODE"
export function errnoException(err: number, syscall: string, original?: string): ErrnoException {
  const code = uvCode(err);
  const message = original ? `${syscall} ${code} ${original}` : `${syscall} ${code}`;
  return newErrno(message, err, code, syscall);
}

// new ExceptionWithHostPort(err, syscall, address, port[, additional])
function exceptionWithHostPort(err: number, syscall: string, address: string, port: number, additional?: string): HostPortException {
  const code = uvCode(err);
  let details = "";
  if (port && port > 0) {
    details = ` ${address}:${port}`;
  } else if (address) {
    details = ` ${address}`;
  }
  if (additional) {
    details += ` - Local (${additional})`;
  }
  const ex = newErrno(`${syscall} ${code}${details}`, err, code, syscall);
  ex.address = address;
  if (port) {
    ex.port = port;
  }
  return ex;
}

// new UVExceptionWithHostPort(err, syscall, address, port): message "syscall CODE: uv message address:port"
function uvExceptionWithHostPort(err: number, syscall: string, address: string, port: number): ErrnoException {
  const code = uvCode(err);
  const uvmsg = __tsn2_errmsg(-err);
  let details = "";
  if (port && port > 0) {
    details = ` ${address}:${port}`;
  } else if (address) {
    details = ` ${address}`;
  }
  const ex = newErrno(`${syscall} ${code}: ${uvmsg}${details}`, err, code, syscall);
  ex.address = address;
  if (port) {
    ex.port = port;
  }
  return ex;
}

// dns's getaddrinfo error ("getaddrinfo ENOTFOUND host")
export function dnsException(err: number, syscall: string, hostname: string): ErrnoException {
  const code = uvCode(err);
  const ex = newErrno(`${syscall} ${code} ${hostname}`, err, code, syscall);
  ex.hostname = hostname;
  return ex;
}

// NodeAggregateError (all the attempts of a multi-address connect failed): code is the first error's
function NodeAggregateError(errors: Error[], message?: string): Error {
  const e = new AggregateError(errors, message ?? "") as AggregateError & { code?: string };
  e.code = errors.length > 0 ? (errors[0] as ErrnoException).code : undefined;
  return e;
}

function ERR_SOCKET_CLOSED(): Error {
  return codedError("ERR_SOCKET_CLOSED", "Socket is closed");
}
function ERR_SOCKET_CLOSED_BEFORE_CONNECTION(): Error {
  return codedError("ERR_SOCKET_CLOSED_BEFORE_CONNECTION", "Socket closed before the connection was established");
}
function ERR_SOCKET_CONNECTION_TIMEOUT(): Error {
  return codedError("ERR_SOCKET_CONNECTION_TIMEOUT", "Socket connection timeout");
}
function ERR_SERVER_ALREADY_LISTEN(): Error {
  return codedError("ERR_SERVER_ALREADY_LISTEN", "Listen method has been called more than once without closing.");
}
function ERR_SERVER_NOT_RUNNING(): Error {
  return codedError("ERR_SERVER_NOT_RUNNING", "Server is not running.");
}
function ERR_INVALID_HANDLE_TYPE(): TypeError {
  return codedTypeError("ERR_INVALID_HANDLE_TYPE", "This handle type cannot be sent");
}
function ERR_SOCKET_BAD_PORT(name: string, port: unknown, allowZero: boolean): RangeError {
  const op = allowZero ? ">=" : ">";
  let shown: string;
  if (typeof port === "number") shown = `type number (${port})`;
  else if (typeof port === "string") shown = `type string ('${port}')`;
  else shown = String(port);
  return codedRangeError("ERR_SOCKET_BAD_PORT", `${name} should be ${op} 0 and < 65536. Received ${shown}.`);
}
function ERR_MISSING_ARGS(names: string): TypeError {
  return codedTypeError("ERR_MISSING_ARGS", `The ${names} arguments must be specified`);
}

// genericNodeError('This socket has been ended by the other party', { code: 'EPIPE' })
function EpipeError(message: string): Error {
  const e = new Error(message) as Error & { code?: string };
  e.code = "EPIPE";
  return e;
}

// internal/validators validatePort
function validatePort(port: number | string, name: string = "Port", allowZero: boolean = true): number {
  if ((typeof port !== "number" && typeof port !== "string") || (typeof port === "string" && port.trim().length === 0) ||
      +port !== (+port >>> 0) || +port > 0xFFFF || (port === 0 && !allowZero)) {
    throw ERR_SOCKET_BAD_PORT(name, port, allowZero);
  }
  return +port | 0;
}

// internal/net isIP / isIPv4 / isIPv6
const v4Seg = "(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])";
const v4Str = `(?:${v4Seg}\\.){3}${v4Seg}`;
const IPv4Reg = new RegExp(`^${v4Str}$`);
const v6Seg = "(?:[0-9a-fA-F]{1,4})";
const IPv6Reg = new RegExp("^(?:" +
  `(?:${v6Seg}:){7}(?:${v6Seg}|:)|` +
  `(?:${v6Seg}:){6}(?:${v4Str}|:${v6Seg}|:)|` +
  `(?:${v6Seg}:){5}(?::${v4Str}|(?::${v6Seg}){1,2}|:)|` +
  `(?:${v6Seg}:){4}(?:(?::${v6Seg}){0,1}:${v4Str}|(?::${v6Seg}){1,3}|:)|` +
  `(?:${v6Seg}:){3}(?:(?::${v6Seg}){0,2}:${v4Str}|(?::${v6Seg}){1,4}|:)|` +
  `(?:${v6Seg}:){2}(?:(?::${v6Seg}){0,3}:${v4Str}|(?::${v6Seg}){1,5}|:)|` +
  `(?:${v6Seg}:){1}(?:(?::${v6Seg}){0,4}:${v4Str}|(?::${v6Seg}){1,6}|:)|` +
  `(?::(?:(?::${v6Seg}){0,5}:${v4Str}|(?::${v6Seg}){1,7}|:))` +
")(?:%[0-9a-zA-Z-.:]{1,})?$");

export function isIPv4(s: string): boolean {
  return IPv4Reg.test(s);
}
export function isIPv6(s: string): boolean {
  return IPv6Reg.test(s);
}
export function isIP(s: string): number {
  if (isIPv4(s)) return 4;
  if (isIPv6(s)) return 6;
  return 0;
}

// ---------------------------------------------------------------------------------------------------------------
// lib/net.js
// ---------------------------------------------------------------------------------------------------------------

const DEFAULT_IPV4_ADDR = "0.0.0.0";
const DEFAULT_IPV6_ADDR = "::";

let autoSelectFamilyDefault = true;
let autoSelectFamilyAttemptTimeoutDefault = 250;

export interface AddressInfo {
  address: string;
  family: string;
  port: number;
}

// the options net.Socket takes (@types/node's SocketConstructorOpts / ConnectOpts subset)
export interface SocketConstructorOpts {
  handle?: TCP;
  fd?: number;
  allowHalfOpen?: boolean;
  readable?: boolean;
  writable?: boolean;
  pauseOnCreate?: boolean;
  manualStart?: boolean;
  noDelay?: boolean;
  keepAlive?: boolean;
  keepAliveInitialDelay?: number;
  readableHighWaterMark?: number;
  writableHighWaterMark?: number;
  highWaterMark?: number;
  signal?: unknown;
  timeout?: number;
}

// the options socket.connect takes (TcpSocketConnectOpts / IpcSocketConnectOpts)
export interface NetConnectOptions {
  port?: number;
  host?: string;
  path?: string;
  localAddress?: string;
  localPort?: number;
  family?: number;
  autoSelectFamily?: boolean;
  autoSelectFamilyAttemptTimeout?: number;
  timeout?: number;
  noDelay?: boolean;
  keepAlive?: boolean;
  keepAliveInitialDelay?: number;
  allowHalfOpen?: boolean;
}

export function getDefaultAutoSelectFamily(): boolean {
  return autoSelectFamilyDefault;
}

export function setDefaultAutoSelectFamily(value: boolean): void {
  autoSelectFamilyDefault = value;
}

export function getDefaultAutoSelectFamilyAttemptTimeout(): number {
  return autoSelectFamilyAttemptTimeoutDefault;
}

export function setDefaultAutoSelectFamilyAttemptTimeout(value: number): void {
  if (value < 10) {
    value = 10;
  }

  autoSelectFamilyAttemptTimeoutDefault = value;
}

function toNumber(x: unknown): number | false {
  // Number(a function) is NaN (v2 cannot run Function.prototype.toString, which ToNumber would call)
  if (typeof x === "function") return false;
  const n = Number(x);
  return n >= 0 ? n : false;
}

export function isPipeName(s: unknown): boolean {
  return typeof s === "string" && toNumber(s) === false;
}

// lib/net.js normalizeArgs: ([port][, host][, ...][, cb]) / (path[, ...][, cb]) / (options[, cb]) → [options, cb | null]
export function normalizeArgs(args: unknown[]): [Record<string, any>, Listener | null] {
  if (args.length === 0) return [{}, null];
  const arg0 = args[0];
  let options: Record<string, any> = {};
  if (typeof arg0 === "object" && arg0 !== null) {
    options = arg0 as Record<string, any>;
  } else if (isPipeName(arg0)) {
    options.path = arg0;
  } else {
    options.port = arg0;
    if (args.length > 1 && typeof args[1] === "string") {
      options.host = args[1];
    }
  }
  const cb = args[args.length - 1];
  return typeof cb !== "function" ? [options, null] : [options, cb as Listener];
}

// Called when creating new Socket, or when re-using a closed Socket
function initSocketHandle(self: Socket): void {
  self._undestroy();
  self._sockname = null;

  // Handle creation may be deferred to bind() or connect() time.
  if (self._handle) {
    self._handle.owner = self;
    // tsn: `self._handle.onread = onStreamRead` — the handle calls onStreamRead itself when it has an owner;
    //      the onread user-buffer option (kBuffer / kBufferGen) is not supported
  }
}

function closeSocketHandle(self: Socket, isException: boolean, isCleanupPending: boolean = false): void {
  const handle = self._handle;
  if (handle) {
    handle.close(() => {
      self.emit("close", isException);
      if (isCleanupPending) {
        handle.owner = null;
        self._handle = null;
        self._sockname = null;
      }
    });
  }
}

export class Socket extends Duplex {
  declare connecting: boolean;
  declare _hadError: boolean;
  // tsn: the original keeps the handle in this[kHandle] with a `_handle` accessor pair
  declare _handle: TCP | null;
  declare _parent: Socket | null;
  declare _host: string | null;
  declare __kLastWriteQueueSize: number;
  declare __kTimeout: UnrefTimer | null;
  __kTimeoutMs: number = 0;
  declare _closeAfterHandlingError: boolean;
  declare __kSetNoDelay: boolean;
  declare __kSetKeepAlive: boolean;
  declare __kSetKeepAliveInitialDelay: number;
  declare _pendingData: unknown;
  declare _pendingEncoding: string;
  declare server: Server | null;
  declare _server: Server | null;
  declare __kBytesRead: number;
  declare __kBytesWritten: number;
  _sockname: AddressInfo | null = null;
  _peername: AddressInfo | null = null;
  // `timeout` set by setTimeout (undefined until then)
  timeout: number | undefined = undefined;
  resetAndClosing: boolean = false;
  _aborted: boolean = false;
  autoSelectFamilyAttemptedAddresses: string[] = [];
  // tsn: the original replaces `this.write` with writeAfterFIN on 'end' (onReadableStreamEnd); here a flag write() checks
  __writeAfterFIN: boolean = false;
  // the pipe path for Unix-domain sockets (net.js keeps it implicit in the handle type)
  __pipe: boolean = false;
  // fields the http server sets on its sockets (expando properties in Node): the response being written, the
  // HTTPParser, the paused flag, setEncoding forbidden, and two bound handlers (see lib/classes/http.ts)
  _httpMessage: Stream | null = null;
  parser: unknown = null;
  _paused: boolean = false;
  __httpSetEncodingForbidden: boolean = false;
  __httpServerManaged: boolean = false;
  __httpResCloseAttached: boolean = false;
  __httpOnError: ((e: Error) => void) | null = null;
  __httpOnResClose: Listener | null = null;

  constructor(options?: SocketConstructorOpts) {
    // tsn: the original builds `options = { ...options }` and sets allowHalfOpen / emitClose / autoDestroy /
    //      decodeStrings on it before `stream.Duplex.call(this, options)`; here the Duplex options are built directly
    // Default to *not* allowing half open sockets.
    // For backwards compat do not emit close on destroy.
    // Handle strings directly.
    super({
      allowHalfOpen: Boolean(options?.allowHalfOpen),
      emitClose: false,
      autoDestroy: true,
      decodeStrings: false,
      readable: options?.readable,
      writable: options?.writable,
      highWaterMark: options?.highWaterMark,
      readableHighWaterMark: options?.readableHighWaterMark,
      writableHighWaterMark: options?.writableHighWaterMark,
    });

    if (options?.keepAliveInitialDelay !== undefined) {
      if (options.keepAliveInitialDelay < 0) {
        options.keepAliveInitialDelay = 0;
      }
    }

    this.connecting = false;
    this._hadError = false;
    this._handle = null;
    this._parent = null;
    this._host = null;
    this.__kLastWriteQueueSize = 0;
    this.__kTimeout = null;
    this._closeAfterHandlingError = false;

    if (options?.handle) {
      this._handle = options.handle; // private
    } else if (options?.fd !== undefined) {
      // createHandle(fd, false) + handle.open(fd): a pipe or TCP descriptor (ERR_INVALID_FD_TYPE otherwise)
      this._handle = createFdHandle(options.fd);
    }

    this.__kSetNoDelay = Boolean(options?.noDelay);
    this.__kSetKeepAlive = Boolean(options?.keepAlive);
    this.__kSetKeepAliveInitialDelay = ~~((options?.keepAliveInitialDelay ?? 0) / 1000);

    // Shut down the socket when we're finished with it.
    this.on("end", () => onReadableStreamEnd(this));

    initSocketHandle(this);

    this._pendingData = null;
    this._pendingEncoding = "";

    // If we have a handle, then start the flow of data into the
    // buffer.  if not, then this will happen when we connect
    if (this._handle && options?.readable !== false) {
      if (options?.pauseOnCreate) {
        // Stop the handle from reading and pause the stream
        this._handle.reading = false;
        this._handle.readStop();
        this.readableFlowing = false;
      } else if (!options?.manualStart) {
        this.read(0);
      }
    }

    if (options?.signal) {
      __tsn2_unsupported("net.Socket's signal option");
    }

    // Reserve properties
    this.server = null;
    this._server = null;

    // Used after `.destroy()`
    this.__kBytesRead = 0;
    this.__kBytesWritten = 0;
  }

  // Refresh existing timeouts.
  _unrefTimer(): void {
    // `_parent` may be null; we use a loose `!= null` check in case external
    // code sets it to undefined.
    for (let s: Socket | null = this; s != null; s = s._parent) {
      if (s.__kTimeout !== null && s.__kTimeoutMs > 0) {
        s.__kTimeout.refresh();
      }
    }
  }

  // The user has called .end(), and all the bytes have been
  // sent out to the other side.
  _final(cb: StreamCallback): void {
    // If still connecting - defer handling `_final` until 'connect' will happen
    if (this.connecting) {
      this.once("connect", (...a: unknown[]) => this._final(cb));
      return;
    }

    if (!this._handle) {
      cb();
      return;
    }

    const req = new ShutdownWrap();
    req.oncomplete = afterShutdown;
    req.handle = this._handle;
    req.callback = cb;
    const err = this._handle.shutdown(req);

    if (err === 1 || err === UV_ENOTCONN) { // synchronous finish
      cb();
      return;
    } else if (err !== 0) {
      cb(errnoException(err, "shutdown"));
      return;
    }
  }

  write(chunk: unknown, encoding?: unknown, cb?: StreamCallback): boolean {
    if (this.__writeAfterFIN) {
      if (typeof encoding === "function") return writeAfterFIN(this, chunk, null, encoding as StreamCallback);
      return writeAfterFIN(this, chunk, encoding as string | null | undefined, cb);
    }
    return super.write(chunk, encoding as string | null | undefined, cb);
  }
  // stream.Duplex.prototype.write.call(this, …) (writeAfterFIN before the end)
  __duplexWrite(chunk: unknown, encoding: string | null | undefined, cb: StreamCallback | undefined): boolean {
    return super.write(chunk, encoding, cb);
  }

  // Socket.prototype.setTimeout = setStreamTimeout;
  setTimeout(msecs: number, callback?: () => void): Socket {
    return setStreamTimeout(this, msecs, callback);
  }

  // re-arm the idle timer (kTimeout.refresh())
  __refreshTimeout(): void {
    if (this.__kTimeout !== null && this.__kTimeoutMs > 0) this.__kTimeout.refresh();
  }

  __armTimeout(msecs: number): void {
    this.__kTimeoutMs = msecs;
    // reuseOrCreateUnrefTimeout: the idle timer does not keep the process alive
    if (this.__kTimeout !== null) {
      this.__kTimeout.rearm(msecs);
    } else {
      this.__kTimeout = new UnrefTimer(() => this._onTimeout(), msecs);
    }
  }

  _onTimeout(): void {
    const handle = this._handle;
    const lastWriteQueueSize = this.__kLastWriteQueueSize;
    if (lastWriteQueueSize > 0 && handle) {
      // `lastWriteQueueSize !== writeQueueSize` means there is
      // an active write in progress, so we suppress the timeout.
      const writeQueueSize = handle.writeQueueSize;
      if (lastWriteQueueSize !== writeQueueSize) {
        this.__kLastWriteQueueSize = writeQueueSize;
        this._unrefTimer();
        return;
      }
    }
    this.emit("timeout");
  }

  setNoDelay(enable?: boolean): Socket {
    // Backwards compatibility: assume true when `enable` is omitted
    const on = Boolean(enable === undefined ? true : enable);

    if (!this._handle) {
      this.__kSetNoDelay = on;
      return this;
    }

    if (on !== this.__kSetNoDelay) {
      this.__kSetNoDelay = on;
      this._handle.setNoDelay(on);
    }

    return this;
  }

  setKeepAlive(enable?: boolean, initialDelayMsecs?: number): Socket {
    // tsn: the object form (setKeepAlive({ enable, initialDelay, interval, count })) and interval / count are not supported
    const on = Boolean(enable);
    const initialDelay = ~~((initialDelayMsecs ?? 0) / 1000);

    if (!this._handle) {
      this.__kSetKeepAlive = on;
      this.__kSetKeepAliveInitialDelay = initialDelay;
      return this;
    }

    if (on !== this.__kSetKeepAlive ||
        (on && this.__kSetKeepAliveInitialDelay !== initialDelay)) {
      this.__kSetKeepAlive = on;
      this.__kSetKeepAliveInitialDelay = initialDelay;
      this._handle.setKeepAlive(on, initialDelay);
    }

    return this;
  }

  address(): AddressInfo | {} {
    return this.__sockname() ?? {};
  }

  get _connecting(): boolean {
    return this.connecting;
  }

  get pending(): boolean {
    return !this._handle || this.connecting;
  }

  get readyState(): string {
    if (this.connecting) {
      return "opening";
    } else if (this.readable && this.writable) {
      return "open";
    } else if (this.readable && !this.writable) {
      return "readOnly";
    } else if (!this.readable && this.writable) {
      return "writeOnly";
    }
    return "closed";
  }

  get bufferSize(): number | undefined {
    if (this._handle) {
      return this.writableLength;
    }
    return undefined;
  }

  // Socket.prototype[kUpdateTimer] is _unrefTimer
  __kUpdateTimer(): void {
    this._unrefTimer();
  }

  // Just call handle.readStart until we have enough in the buffer
  _read(n: number): void {
    if (this.connecting || !this._handle) {
      this.once("connect", (...a: unknown[]) => this._read(n));
    } else if (!this._handle.reading) {
      tryReadStart(this);
    }
  }

  end(data?: unknown, encoding?: unknown, callback?: StreamCallback): Socket {
    super.end(data, encoding as string | null | undefined, callback);
    return this;
  }

  resetAndDestroy(): Socket {
    if (this._handle) {
      if (this._handle.isPipe)
        throw ERR_INVALID_HANDLE_TYPE();
      if (this.connecting) {
        this.once("connect", (...a: unknown[]) => this._reset());
      } else {
        this._reset();
      }
    } else {
      this.destroy(ERR_SOCKET_CLOSED());
    }
    return this;
  }

  // tsn: pause / resume / read only differ from Duplex's with the onread user-buffer option (kBuffer), not supported

  // the http server forbids changing the encoding of its sockets (_http_server.js socketSetEncoding)
  setEncoding(enc: string): Socket {
    if (this.__httpSetEncodingForbidden) {
      throw codedError("ERR_HTTP_SOCKET_ENCODING", "Changing the socket encoding is not allowed per RFC7230 Section 3.");
    }
    super.setEncoding(enc);
    return this;
  }

  destroySoon(): void {
    if (this.writable)
      this.end();

    if (this.writableFinished)
      this.destroy();
    else
      this.once("finish", (...a: unknown[]) => this.destroy());
  }

  _destroy(exception: Error | null, cb: StreamCallback): void {
    this.connecting = false;

    // `_parent` may be null; we use a loose `!= null` check in case external
    // code sets it to undefined.
    for (let s: Socket | null = this; s != null; s = s._parent) {
      if (s.__kTimeout) { s.__kTimeout.close(); s.__kTimeout = null; s.__kTimeoutMs = 0; }
    }

    if (this._handle) {
      const isException = exception ? true : false;
      // `bytesRead` and `kBytesWritten` should be accessible after `.destroy()`
      this.__kBytesRead = this._handle.bytesRead;
      this.__kBytesWritten = this._handle.bytesWritten;

      if (this.resetAndClosing) {
        this.resetAndClosing = false;
        const err = this._handle.reset(() => {
          this.emit("close", isException);
        });
        if (err)
          this.emit("error", errnoException(err, "reset"));
      } else if (this._closeAfterHandlingError) {
        // Enqueue closing the socket as a microtask, so that the socket can be
        // accessible when an `error` event is handled in the `next tick queue`.
        queueMicrotask(() => closeSocketHandle(this, isException, true));
      } else {
        closeSocketHandle(this, isException);
      }

      if (!this._closeAfterHandlingError) {
        this._handle.owner = null; // tsn: `this._handle.onread = noop`
        this._handle = null;
        this._sockname = null;
      }
      cb(exception);
    } else {
      cb(exception);
      process.nextTick(emitCloseNT, this);
    }

    if (this._server) {
      this._server._connections--;
      this._server._emitCloseIfDrained();
    }
  }

  _reset(): Socket {
    this.resetAndClosing = true;
    this.destroy();
    return this;
  }

  // tsn: the original _getpeername / _getsockname return {} when there is nothing; here null (callers map it)
  _getpeername(): AddressInfo | null {
    if (!this._handle || this._handle.isPipe || this.connecting) {
      return this._peername;
    } else if (!this._peername) {
      const out: AddressInfo = { address: "", family: "", port: 0 };
      const err = this._handle.getpeername(out);
      if (err) return null;
      this._peername = out;
    }
    return this._peername;
  }

  get bytesRead(): number {
    return this._handle ? this._handle.bytesRead : this.__kBytesRead;
  }

  get remoteAddress(): string | undefined {
    return this._getpeername()?.address;
  }

  get remoteFamily(): string | undefined {
    return this._getpeername()?.family;
  }

  get remotePort(): number | undefined {
    return this._getpeername()?.port;
  }

  __sockname(): AddressInfo | null {
    if (!this._handle || this._handle.isPipe) {
      return null;
    } else if (!this._sockname) {
      const out: AddressInfo = { address: "", family: "", port: 0 };
      // FIXME(bnoordhuis) Throw when the return value is not 0?
      this._handle.getsockname(out);
      this._sockname = out;
    }
    return this._sockname;
  }

  get localAddress(): string | undefined {
    return this.__sockname()?.address;
  }

  get localPort(): number | undefined {
    return this.__sockname()?.port;
  }

  get localFamily(): string | undefined {
    return this.__sockname()?.family;
  }

  // Socket.prototype[kAfterAsyncWrite]
  __kAfterAsyncWrite(): void {
    this.__kLastWriteQueueSize = 0;
  }

  _writeGeneric(writev: boolean, data: unknown, chunks: WritevChunk[] | null, encoding: string, cb: StreamCallback): void {
    // tsn: with writev the original passes the chunk array as `data`; here it is the separate parameter `chunks`
    // If we are still connecting, then buffer this for later.
    // The Writable logic will buffer up any more writes while
    // waiting for this one to be done.
    if (this.connecting) {
      this._pendingData = writev ? chunks : data;
      this._pendingEncoding = encoding;
      const onClose = (...a: unknown[]): void => {
        cb(ERR_SOCKET_CLOSED_BEFORE_CONNECTION());
      };
      this.once("connect", (...a: unknown[]) => {
        this.off("close", onClose);
        this._writeGeneric(writev, data, chunks, encoding, cb);
      });
      this.once("close", onClose);
      return;
    }
    this._pendingData = null;
    this._pendingEncoding = "";

    if (!this._handle) {
      cb(ERR_SOCKET_CLOSED());
      return;
    }

    this._unrefTimer();

    let req: WriteWrap;
    if (writev)
      req = writevGeneric(this, chunks as WritevChunk[], cb);
    else
      req = writeGeneric(this, data, encoding, cb);
    if (req.async)
      this.__kLastWriteQueueSize = req.bytes;
  }

  _writev(chunks: WritevChunk[], cb: StreamCallback): void {
    this._writeGeneric(true, null, chunks, "", cb);
  }

  _write(data: unknown, encoding: string, cb: StreamCallback): void {
    this._writeGeneric(false, data, null, encoding, cb);
  }

  // Legacy alias.
  get _bytesDispatched(): number {
    return this._handle ? this._handle.bytesWritten : this.__kBytesWritten;
  }

  get bytesWritten(): number | undefined {
    let bytes = this._bytesDispatched;
    const data = this._pendingData;
    const encoding = this._pendingEncoding;
    const writableBuffer = this.writableBuffer;

    if (!writableBuffer)
      return undefined;

    for (const el of writableBuffer) {
      if (el === null) continue;
      bytes += el.chunk instanceof Buffer ?
        el.chunk.length :
        Buffer.byteLength(el.chunk as string, el.encoding as BufferEncoding);
    }

    if (Array.isArray(data)) {
      // Was a writev, iterate over chunks to get total length
      for (const c of data as WritevChunk[]) {
        if (c.chunk instanceof Buffer)
          bytes += c.chunk.length;
        else
          bytes += Buffer.byteLength(c.chunk as string, c.encoding as BufferEncoding);
      }
    } else if (data) {
      // Writes are either a string or a Buffer.
      if (typeof data !== "string")
        bytes += (data as Buffer).length;
      else
        bytes += Buffer.byteLength(data, encoding as BufferEncoding);
    }

    return bytes;
  }

  connect(...args: unknown[]): Socket {
    const normalized = normalizeArgs(args);
    const cb = normalized[1];
    return Socket_prototype_connect(this, normalized[0] as NetConnectOptions, cb === null ? undefined : (cb as () => void));
  }

  // Socket.prototype[kReinitializeHandle]
  __kReinitializeHandle(handle: TCP): void {
    this._handle?.close();

    this._handle = handle;
    this._handle.owner = this;

    initSocketHandle(this);
  }

  ref(): Socket {
    if (!this._handle) {
      this.once("connect", (...a: unknown[]) => this.ref());
      return this;
    }

    this._handle.ref();

    return this;
  }

  unref(): Socket {
    if (!this._handle) {
      this.once("connect", (...a: unknown[]) => this.unref());
      return this;
    }

    this._handle.unref();

    return this;
  }
}

function afterShutdown(req: ShutdownWrap): void {
  // const self = this.handle[owner_symbol];
  (req.callback as StreamCallback)();
}

// Provide a better error message when we call end() as a result
// of the other side sending a FIN.  The standard 'write after end'
// is overly vague, and makes it seem like the user's code is to blame.
function writeAfterFIN(self: Socket, chunk: unknown, encoding: string | null | undefined, cb: StreamCallback | undefined): boolean {
  if (!self.writableEnded) {
    return self.__duplexWrite(chunk, encoding, cb);
  }

  // (the `typeof encoding === 'function'` shuffle is done by Socket.write)

  const er = EpipeError("This socket has been ended by the other party");
  if (typeof cb === "function") {
    process.nextTick(cb, er);
  }
  self.destroy(er);

  return false;
}

function tryReadStart(socket: Socket): void {
  // Not already reading, start the flow
  const handle = socket._handle as TCP;
  handle.reading = true;
  const err = handle.readStart();
  if (err)
    socket.destroy(errnoException(err, "read"));
}

// Called when the 'end' event is emitted.
function onReadableStreamEnd(self: Socket): void {
  if (!self.allowHalfOpen) {
    self.__writeAfterFIN = true; // this.write = writeAfterFIN;
  }
}

function emitCloseNT(self: Socket): void {
  self.emit("close", false);
}

function checkBindError(err: number, port: number, handle: TCP): number {
  // EADDRINUSE may not be reported until we call listen() or connect().
  // To complicate matters, a failed bind() followed by listen() or connect()
  // will implicitly bind to a random port. Ergo, check that the socket is
  // bound to the expected port before calling listen() or connect().
  if (err === 0 && port > 0 && !handle.isPipe) {
    const out: AddressInfo = { address: "", family: "", port: 0 };
    err = handle.getsockname(out);
    if (err === 0 && port !== out.port) {
      err = UV_EADDRINUSE;
    }
  }
  return err;
}

function internalConnect(
  self: Socket, address: string, port: number, addressType: number, localAddress: string | undefined, localPort: number | undefined): void {
  // TODO return promise from Socket.prototype.connect which
  // wraps _connectReq.

  let err = 0;
  const handle = self._handle as TCP;

  if (localAddress || localPort) {
    if (addressType === 4) {
      localAddress ||= DEFAULT_IPV4_ADDR;
      err = handle.bind(localAddress, localPort ?? 0);
    } else { // addressType === 6
      localAddress ||= DEFAULT_IPV6_ADDR;
      err = handle.bind6(localAddress, localPort ?? 0);
    }

    err = checkBindError(err, localPort ?? 0, handle);
    if (err) {
      const ex = exceptionWithHostPort(err, "bind", localAddress as string, localPort ?? 0);
      self.destroy(ex);
      return;
    }
  }

  self.emit("connectionAttempt", address, port, addressType);

  if (addressType === 6 || addressType === 4) {
    const req = new ConnectWrap();
    req.oncomplete = afterConnect;
    req.address = address;
    req.port = port;
    req.localAddress = localAddress;
    req.localPort = localPort;
    req.addressType = addressType;

    err = handle.connect(req, address, port);
  } else {
    const req = new ConnectWrap();
    req.address = address;
    req.oncomplete = afterConnect;

    err = handle.connectPipe(req, address);
  }

  if (err) {
    const sockname = self.__sockname();
    let details: string | undefined;

    if (sockname) {
      details = sockname.address + ":" + sockname.port;
    }

    const ex = exceptionWithHostPort(err, "connect", address, port, details);
    self.destroy(ex);
  }
}

// lookupAndConnectMultiple's `context` object
class ConnectContext {
  socket: Socket;
  addresses: LookupAddress[];
  current: number = 0;
  port: number;
  localPort: number | undefined;
  timeout: number;
  __kTimeout: ReturnType<typeof setTimeout> | null = null;
  errors: Error[] = [];
  constructor(socket: Socket, addresses: LookupAddress[], port: number, localPort: number | undefined, timeout: number) {
    this.socket = socket;
    this.addresses = addresses;
    this.port = port;
    this.localPort = localPort;
    this.timeout = timeout;
  }
}

function internalConnectMultiple(context: ConnectContext, canceled?: boolean): void {
  if (context.__kTimeout) clearTimeout(context.__kTimeout);
  const self = context.socket;

  // We were requested to abort. Stop all operations
  if (self._aborted) {
    return;
  }

  // All connections have been tried without success, destroy with error
  if (canceled || context.current === context.addresses.length) {
    if (context.errors.length === 0) {
      self.destroy(ERR_SOCKET_CONNECTION_TIMEOUT());
      return;
    }

    self.destroy(NodeAggregateError(context.errors));
    return;
  }

  const current = context.current++;

  if (current > 0) {
    self.__kReinitializeHandle(new TCP(false, false));
  }

  const { localPort, port } = context;
  const { address, family: addressType } = context.addresses[current];
  let localAddress: string | undefined;
  let err = 0;
  const handle = self._handle as TCP;

  if (localPort) {
    if (addressType === 4) {
      localAddress = DEFAULT_IPV4_ADDR;
      err = handle.bind(localAddress, localPort);
    } else { // addressType === 6
      localAddress = DEFAULT_IPV6_ADDR;
      err = handle.bind6(localAddress, localPort);
    }

    err = checkBindError(err, localPort, handle);
    if (err) {
      context.errors.push(exceptionWithHostPort(err, "bind", localAddress, localPort));
      internalConnectMultiple(context);
      return;
    }
  }

  self.emit("connectionAttempt", address, port, addressType);

  const req = new ConnectWrap();
  // req.oncomplete = FunctionPrototypeBind(afterConnectMultiple, undefined, context, current);
  req.oncomplete = (status: number, h: TCP, r: ConnectWrap, readable: boolean, writable: boolean) =>
    afterConnectMultiple(context, current, status, h, r, readable, writable);
  req.address = address;
  req.port = port;
  req.localAddress = localAddress;
  req.localPort = localPort;
  req.addressType = addressType;

  self.autoSelectFamilyAttemptedAddresses.push(`${address}:${port}`);

  err = handle.connect(req, address, port);

  if (err) {
    const sockname = self.__sockname();
    let details: string | undefined;

    if (sockname) {
      details = sockname.address + ":" + sockname.port;
    }

    const ex = exceptionWithHostPort(err, "connect", address, port, details);
    context.errors.push(ex);

    self.emit("connectionAttemptFailed", address, port, addressType, ex);
    internalConnectMultiple(context);
    return;
  }

  if (current < context.addresses.length - 1) {
    // If the attempt has not returned an error, start the connection timer
    context.__kTimeout = setTimeout(() => internalConnectMultipleTimeout(context, req, handle), context.timeout);
  }
}

function Socket_prototype_connect(self: Socket, options: NetConnectOptions, cb: (() => void) | undefined): Socket {
  if (cb !== undefined) {
    self.once("connect", (...a: unknown[]) => cb());
  }

  // If the parent is already connecting, do not attempt to connect again
  if (self._parent?.connecting) {
    return self;
  }

  // options.port === null will be checked later.
  if (options.port === undefined && options.path == null)
    throw ERR_MISSING_ARGS('"options", "port", and "path"');

  self.__writeAfterFIN = false; // if (this.write !== Socket.prototype.write) this.write = Socket.prototype.write;

  if (self.destroyed) {
    self._handle = null;
    self._peername = null;
    self._sockname = null;
  }

  const path = options.path;
  const pipe = !!path;

  if (!self._handle) {
    self._handle = new TCP(pipe, false);
    initSocketHandle(self);
  }

  self._unrefTimer();

  self.connecting = true;

  if (pipe) {
    internalConnect(self, path as string, 0, 0, undefined, undefined);
  } else {
    lookupAndConnect(self, options);
  }
  return self;
}

// dns.lookup's result entries
class LookupAddress {
  address: string;
  family: number;
  constructor(address: string, family: number) {
    this.address = address;
    this.family = family;
  }
}

// tsn: dns.lookup(host, { all, family }) on the getaddrinfo native. libuv runs getaddrinfo on its thread pool and
//      delivers the result later; here it is resolved synchronously and delivered from a timer (a later loop turn).
function dnsLookup(host: string, family: number, callback: (err: Error | null, addresses: LookupAddress[]) => void): void {
  const list = __tsn2_getaddrinfo(host, 0);
  let err: Error | null = null;
  const out: LookupAddress[] = [];
  if (list.length === 1 && typeof list[0] === "number") {
    // a libuv EAI code (negative)
    err = dnsException(list[0] as number, "getaddrinfo", host);
  } else {
    for (let i = 0; i + 1 < list.length; i += 2) {
      const ip = list[i] as string;
      const fam = list[i + 1] === "IPv6" ? 6 : 4;
      if (family === 0 || family === fam) out.push(new LookupAddress(ip, fam));
    }
  }
  setTimeout(() => callback(err, out), 0);
}

function lookupAndConnect(self: Socket, options: NetConnectOptions): void {
  const { localAddress, localPort } = options;
  const host = options.host || "localhost";
  let port = options.port;
  let autoSelectFamilyAttemptTimeout = options.autoSelectFamilyAttemptTimeout;
  let autoSelectFamily = options.autoSelectFamily;

  if (localAddress && !isIP(localAddress)) {
    throw codedTypeError("ERR_INVALID_IP_ADDRESS", `Invalid IP address: ${localAddress}`);
  }

  if (port !== undefined) {
    if (typeof port !== "number" && typeof port !== "string") throw codedTypeError("ERR_INVALID_ARG_TYPE", `The "options.port" property must be one of type number or string. ${describeReceived(port)}`);
    validatePort(port);
  }
  const p = (port ?? 0) | 0;

  if (autoSelectFamily == null) {
    autoSelectFamily = autoSelectFamilyDefault;
  }

  if (autoSelectFamilyAttemptTimeout != null) {
    if (autoSelectFamilyAttemptTimeout < 10) {
      autoSelectFamilyAttemptTimeout = 10;
    }
  } else {
    autoSelectFamilyAttemptTimeout = autoSelectFamilyAttemptTimeoutDefault;
  }

  // If host is an IP, skip performing a lookup
  const addressType = isIP(host);
  if (addressType) {
    process.nextTick(() => {
      if (self.connecting)
        internalConnect(self, host, p, addressType, localAddress, localPort);
    });
    return;
  }

  // tsn: options.lookup (a custom lookup function) and dns hints are not supported
  const family = options.family === 4 || options.family === 6 ? options.family : 0;

  self._host = host;

  if (family !== 4 && family !== 6 && !localAddress && autoSelectFamily) {
    lookupAndConnectMultiple(self, host, options, p, localAddress, localPort, autoSelectFamilyAttemptTimeout);
    return;
  }

  dnsLookup(host, family, (err: Error | null, addresses: LookupAddress[]) => {
    const ip = addresses.length > 0 ? addresses[0].address : undefined;
    const addressType = addresses.length > 0 ? addresses[0].family : undefined;
    self.emit("lookup", err, ip, addressType, host);

    // It's possible we were destroyed while looking this up.
    // XXX it would be great if we could cancel the promise returned by
    // the look up.
    if (!self.connecting) return;

    if (err) {
      // net.createConnection() creates a net.Socket object and immediately
      // calls net.Socket.connect() on it (that's us). There are no event
      // listeners registered yet so defer the error event to the next tick.
      process.nextTick(connectErrorNT, self, err);
    } else {
      self._unrefTimer();
      internalConnect(self, ip as string, p, addressType as number, localAddress, localPort);
    }
  });
}

function lookupAndConnectMultiple(
  self: Socket, host: string, options: NetConnectOptions, port: number, localAddress: string | undefined, localPort: number | undefined, timeout: number,
): void {
  dnsLookup(host, 0, (err: Error | null, addresses: LookupAddress[]) => {
    // It's possible we were destroyed while looking this up.
    // XXX it would be great if we could cancel the promise returned by
    // the look up.
    if (!self.connecting) {
      return;
    } else if (err) {
      self.emit("lookup", err, undefined, undefined, host);

      // net.createConnection() creates a net.Socket object and immediately
      // calls net.Socket.connect() on it (that's us). There are no event
      // listeners registered yet so defer the error event to the next tick.
      process.nextTick(connectErrorNT, self, err);
      return;
    }

    // Filter addresses by only keeping the one which are either IPv4 or IPV6.
    // The first valid address determines which group has preference on the
    // alternate family sorting which happens later.
    const validAddresses: LookupAddress[][] = [[], []];
    const validIps: string[][] = [[], []];
    let first6: boolean | null = null; // tsn: the original's `destinations` object ({ 6: 0, 4: 1 } or { 4: 0, 6: 1 })
    for (let i = 0, l = addresses.length; i < l; i++) {
      const address = addresses[i];
      const { address: ip, family: addressType } = address;
      self.emit("lookup", err, ip, addressType, host);
      // It's possible we were destroyed while looking this up.
      if (!self.connecting) {
        return;
      }
      if (isIP(ip) && (addressType === 4 || addressType === 6)) {
        first6 ??= addressType === 6;

        const destination = (addressType === 6) === first6 ? 0 : 1;

        // Only try an address once
        if (!validIps[destination].includes(ip)) {
          validAddresses[destination].push(address);
          validIps[destination].push(ip);
        }
      }
    }

    // When no AAAA or A records are available, fail on the first one
    if (!validAddresses[0].length && !validAddresses[1].length) {
      return;
    }

    // Sort addresses alternating families
    const toAttempt: LookupAddress[] = [];
    for (let i = 0, l = Math.max(validAddresses[0].length, validAddresses[1].length); i < l; i++) {
      if (i < validAddresses[0].length) {
        toAttempt.push(validAddresses[0][i]);
      }
      if (i < validAddresses[1].length) {
        toAttempt.push(validAddresses[1][i]);
      }
    }

    if (toAttempt.length === 1) {
      const { address: ip, family: addressType } = toAttempt[0];

      self._unrefTimer();
      internalConnect(self, ip, port, addressType, localAddress, localPort);

      return;
    }

    self.autoSelectFamilyAttemptedAddresses = [];

    const context = new ConnectContext(self, toAttempt, port, localPort, timeout);

    self._unrefTimer();
    internalConnectMultiple(context);
  });
}

function connectErrorNT(self: Socket, err: Error): void {
  self.destroy(err);
}

function afterConnect(status: number, handle: TCP, req: ConnectWrap, readable: boolean, writable: boolean): void {
  const self = handle.owner as Socket | null;

  // Callback may come after call to destroy
  if (self === null || self.destroyed) {
    return;
  }

  self.connecting = false;
  self._sockname = null;

  if (status === 0) {
    if (self.readable && !readable) {
      self.push(null);
      self.read();
    }
    if (self.writable && !writable) {
      self.end();
    }
    self._unrefTimer();

    if (self.__kSetNoDelay) {
      (self._handle as TCP).setNoDelay(true);
    }

    if (self.__kSetKeepAlive) {
      (self._handle as TCP).setKeepAlive(true, self.__kSetKeepAliveInitialDelay);
    }

    self.emit("connect");
    self.emit("ready");

    // Start the first read, or get an immediate EOF.
    // this doesn't actually consume any bytes, because len=0.
    if (readable && !self.isPaused())
      self.read(0);
  } else {
    let details: string | undefined;
    if (req.localAddress && req.localPort) {
      details = req.localAddress + ":" + req.localPort;
    }
    const ex = exceptionWithHostPort(status,
                                     "connect",
                                     req.address,
                                     req.port,
                                     details);
    if (details) {
      ex.localAddress = req.localAddress;
      ex.localPort = req.localPort;
    }

    self.emit("connectionAttemptFailed", req.address, req.port, req.addressType, ex);
    self.destroy(ex);
  }
}

function createConnectionError(req: ConnectWrap, status: number): HostPortException {
  let details: string | undefined;

  if (req.localAddress && req.localPort) {
    details = req.localAddress + ":" + req.localPort;
  }

  const ex = exceptionWithHostPort(status,
                                   "connect",
                                   req.address,
                                   req.port,
                                   details);
  if (details) {
    ex.localAddress = req.localAddress;
    ex.localPort = req.localPort;
  }

  return ex;
}

function afterConnectMultiple(context: ConnectContext, current: number, status: number, handle: TCP, req: ConnectWrap, readable: boolean, writable: boolean): void {
  // Make sure another connection is not spawned
  if (context.__kTimeout) clearTimeout(context.__kTimeout);

  // One of the connection has completed and correctly dispatched but after timeout, ignore this one
  if (status === 0 && current !== context.current - 1) {
    handle.close();
    return;
  }

  const self = context.socket;

  // Some error occurred, add to the list of exceptions
  if (status !== 0) {
    const ex = createConnectionError(req, status);
    context.errors.push(ex);

    self.emit("connectionAttemptFailed", req.address, req.port, req.addressType, ex);

    // Try the next address, unless we were aborted
    if (context.socket.connecting) {
      internalConnectMultiple(context, status === UV_ECANCELED);
    }

    return;
  }

  afterConnect(status, self._handle as TCP, req, readable, writable);
}

function internalConnectMultipleTimeout(context: ConnectContext, req: ConnectWrap, handle: TCP): void {
  context.socket.emit("connectionAttemptTimeout", req.address, req.port, req.addressType);

  req.oncomplete = null;
  context.errors.push(createConnectionError(req, UV_ETIMEDOUT));
  handle.close();

  // Try the next address, unless we were aborted
  if (context.socket.connecting) {
    internalConnectMultiple(context);
  }
}

// the options net.Server takes (@types/node's ServerOpts subset)
export interface ServerOpts {
  allowHalfOpen?: boolean;
  pauseOnConnect?: boolean;
  noDelay?: boolean;
  keepAlive?: boolean;
  keepAliveInitialDelay?: number;
  highWaterMark?: number;
}

// the options server.listen takes (ListenOptions subset)
export interface ListenOptions {
  port?: number;
  host?: string;
  path?: string;
  backlog?: number;
  exclusive?: boolean;
  ipv6Only?: boolean;
  reusePort?: boolean;
  readableAll?: boolean;
  writableAll?: boolean;
}

export class Server extends EventEmitter {
  _connections: number;
  _handle: TCP | null;
  _usingWorkers: boolean;
  _unref: boolean;
  _listeningId: number;
  allowHalfOpen: boolean;
  pauseOnConnect: boolean;
  noDelay: boolean;
  keepAlive: boolean;
  keepAliveInitialDelay: number;
  highWaterMark: number;
  maxConnections: number | undefined = undefined;
  _pipeName: string | undefined = undefined;
  _connectionKey: string = "";

  constructor(opts?: unknown, listener?: (socket: Socket) => void) {
    super();

    let options: ServerOpts | undefined;
    let connectionListener = listener;
    if (typeof opts === "function") {
      connectionListener = opts as (socket: Socket) => void;
      options = {};
    } else if (opts === null || opts === undefined || typeof opts === "object") {
      options = (opts ?? {}) as ServerOpts;
    } else {
      throw invalidArgType("options", "Object", opts);
    }
    if (typeof connectionListener === "function") {
      this.on("connection", connectionListener);
    }
    let keepAliveInitialDelay = options?.keepAliveInitialDelay;
    if (keepAliveInitialDelay !== undefined) {
      if (keepAliveInitialDelay < 0) {
        keepAliveInitialDelay = 0;
      }
    }
    let highWaterMark = options?.highWaterMark;
    if (highWaterMark !== undefined) {
      if (highWaterMark < 0) {
        highWaterMark = __getDefaultHighWaterMark(false);
      }
    }

    this._connections = 0;

    this._handle = null;
    this._usingWorkers = false;
    this._unref = false;
    this._listeningId = 1;

    this.allowHalfOpen = options?.allowHalfOpen || false;
    this.pauseOnConnect = !!options?.pauseOnConnect;
    this.noDelay = Boolean(options?.noDelay);
    this.keepAlive = Boolean(options?.keepAlive);
    this.keepAliveInitialDelay = ~~((keepAliveInitialDelay ?? 0) / 1000);
    this.highWaterMark = highWaterMark ?? __getDefaultHighWaterMark(false);
  }

  // Server.prototype._listen2 = setupListenHandle;  // legacy alias
  _listen2(address: string | null, port: number, addressType: number, backlog: number, fd: number | undefined): void {
    setupListenHandle(this, address, port, addressType, backlog, fd);
  }

  // tsn: Server.prototype.listen(...args) normalizes its arguments; the forms are separate methods
  listen(...args: unknown[]): Server {
    const normalized = normalizeArgs(args);
    const options = normalized[0];
    const cb = normalized[1];
    if (options._handle !== undefined || options.handle !== undefined || options.fd !== undefined) {
      __tsn2_unsupported("server.listen of a handle or fd");
    }
    // (handle, backlog) or (path, backlog) or (port, backlog), (port, host, backlog)
    const backlogFromArgs = toNumber(args.length > 1 && args[1]) || toNumber(args.length > 2 && args[2]) || 0;
    const noPort = args.length === 0 || typeof args[0] === "function" || (options.port === undefined && "port" in options) || options.port === null;
    return Server_prototype_listen(this, options as ListenOptions, cb === null ? undefined : (cb as () => void), noPort, backlogFromArgs);
  }

  get listening(): boolean {
    return !!this._handle;
  }

  address(): AddressInfo | string | null {
    if (this._handle && !this._handle.isPipe) {
      const out: AddressInfo = { address: "", family: "", port: 0 };
      const err = this._handle.getsockname(out);
      if (err) {
        throw errnoException(err, "address");
      }
      return out;
    } else if (this._pipeName) {
      return this._pipeName;
    }
    return null;
  }

  getConnections(cb: (err: Error | null, count: number) => void): Server {
    const self = this;

    function end(err: Error | null, connections: number): void {
      process.nextTick(cb, err, connections);
    }

    end(null, this._connections);
    return this;
  }

  close(cb?: (err?: Error | null) => void): Server {
    this._listeningId++;
    if (typeof cb === "function") {
      if (!this._handle) {
        this.once("close", (...a: unknown[]) => {
          cb(ERR_SERVER_NOT_RUNNING());
        });
      } else {
        this.once("close", (...a: unknown[]) => cb());
      }
    }

    if (this._handle) {
      this._handle.close();
      this._handle = null;
    }

    this._emitCloseIfDrained();

    return this;
  }

  _emitCloseIfDrained(): void {
    if (this._handle || this._connections) {
      return;
    }

    process.nextTick(emitServerCloseNT, this);
  }

  ref(): Server {
    this._unref = false;

    if (this._handle)
      this._handle.ref();

    return this;
  }

  unref(): Server {
    this._unref = true;

    if (this._handle)
      this._handle.unref();

    return this;
  }
}

// Returns handle if it can be created, or error code if it can't
function createServerHandle(address: string | null, port: number, addressType: number, fd: number | undefined): TCP | number {
  let err = 0;
  // Assign handle in listen, and clean up if bind or listen fails
  let handle: TCP;

  let isTCP = false;
  if (typeof fd === "number" && fd >= 0) {
    // tsn: listening on an inherited descriptor (createHandle(fd, true)) is not supported
    __tsn2_unsupported("server.listen({ fd })");
  } else if (port === -1 && addressType === -1) {
    handle = new TCP(true, true);
  } else {
    handle = new TCP(false, true);
    isTCP = true;
  }

  if (address || port || isTCP) {
    if (!address) {
      // Try binding to ipv6 first
      err = handle.bind6(DEFAULT_IPV6_ADDR, port);
      if (err) {
        handle.close();
        // Fallback to ipv4
        return createServerHandle(DEFAULT_IPV4_ADDR, port, 4, undefined);
      }
    } else if (addressType === 6) {
      err = handle.bind6(address, port);
    } else {
      err = handle.bind(address, port);
    }
  }

  if (err) {
    handle.close();
    return err;
  }

  return handle;
}

function setupListenHandle(self: Server, address: string | null, port: number, addressType: number, backlog: number, fd: number | undefined): void {
  // If there is not yet a handle, we need to create one and bind.
  // In the case of a server sent via IPC, we don't need to do this.
  if (!self._handle) {
    let rval: TCP | number | null = null;

    // Try to bind to the unspecified IPv6 address, see if IPv6 is available
    if (!address && typeof fd !== "number") {
      rval = createServerHandle(DEFAULT_IPV6_ADDR, port, 6, fd);

      if (typeof rval === "number") {
        rval = null;
        address = DEFAULT_IPV4_ADDR;
        addressType = 4;
      } else {
        address = DEFAULT_IPV6_ADDR;
        addressType = 6;
      }
    }

    if (rval === null)
      rval = createServerHandle(address, port, addressType, fd);

    if (typeof rval === "number") {
      const error = uvExceptionWithHostPort(rval, "listen", address as string, port);
      process.nextTick(emitErrorNT, self, error);
      return;
    }
    self._handle = rval;
  }

  const handle = self._handle;
  handle.onconnection = onconnection;
  handle.owner = self;

  // Use a backlog of 512 entries. We pass 511 to the listen() call because
  // the kernel does: backlogsize = roundup_pow_of_two(backlogsize + 1);
  // which will thus give us a backlog of 512 entries.
  const err = handle.listen(backlog || 511);

  if (err) {
    const ex = uvExceptionWithHostPort(err, "listen", address as string, port);
    handle.close();
    self._handle = null;

    process.nextTick(emitErrorNT, self, ex);
    return;
  }

  // Generate connection key, this should be unique to the connection
  self._connectionKey = addressType + ":" + address + ":" + port;

  // Unref the handle if the server was unref'ed prior to listening
  if (self._unref)
    self.unref();

  process.nextTick(emitListeningNT, self);
}

function emitErrorNT(self: Server, err: Error): void {
  self.emit("error", err);
}

function emitListeningNT(self: Server): void {
  // Ensure handle hasn't closed
  if (self._handle)
    self.emit("listening");
}

function listenInCluster(server: Server, address: string | null, port: number, addressType: number,
                         backlog: number, fd: number | undefined): void {
  // tsn: only the primary path (no cluster module)
  // Will create a new handle
  // _listen2 sets up the listened handle, it is still named like this
  // to avoid breaking code that wraps this method
  server._listen2(address, port, addressType, backlog, fd);
}

function Server_prototype_listen(self: Server, options: ListenOptions, cb: (() => void) | undefined, noPort: boolean, backlogFromArgs: number): Server {
  if (self._handle) {
    throw ERR_SERVER_ALREADY_LISTEN();
  }

  if (cb !== undefined) {
    self.once("listening", (...a: unknown[]) => cb());
  }

  //  Refresh the id to make the previous call invalid
  self._listeningId++;

  // ([port][, host][, backlog][, cb]) where port is omitted,
  // that is, listen(), listen(null), listen(cb), or listen(null, cb)
  // or (options[, cb]) where options.port is explicitly set as undefined or
  // null, bind to an arbitrary unused port
  if (noPort && options.path === undefined) {
    options.port = 0;
  }
  // ([port][, host][, backlog][, cb]) where port is specified
  // or (options[, cb]) where options.port is specified
  // or if options.port is normalized as 0 before
  let backlog: number;
  if (typeof options.port === "number" || typeof options.port === "string") {
    validatePort(options.port, "options.port");
    backlog = options.backlog || backlogFromArgs;
    // start TCP server listening on host:port
    if (options.host) {
      lookupAndListen(self, options.port | 0, options.host, backlog);
    } else { // Undefined host, listens on unspecified address
      // Default addressType 4 will be used to search for primary server
      listenInCluster(self, null, options.port | 0, 4,
                      backlog, undefined);
    }
    return self;
  }

  // (path[, backlog][, cb]) or (options[, cb])
  // where path or options.path is a UNIX domain socket or Windows pipe
  if (options.path && isPipeName(options.path)) {
    const pipeName = self._pipeName = options.path;
    backlog = options.backlog || backlogFromArgs;
    listenInCluster(self,
                    pipeName,
                    -1,
                    -1,
                    backlog,
                    undefined);

    if (!self._handle) {
      // Failed and an error shall be emitted in the next tick.
      // Therefore, we directly return.
      return self;
    }

    if (options.readableAll === true || options.writableAll === true) {
      // tsn: uv_pipe_chmod is not supported
      __tsn2_unsupported("server.listen({ readableAll / writableAll })");
    }
    return self;
  }

  // tsn: the original throws ERR_INVALID_ARG_VALUE with util.inspect(options) in the message; inspect of an object is not available
  return __tsn2_unsupported("server.listen() options without port or path (ERR_INVALID_ARG_VALUE)");
}

function lookupAndListen(self: Server, port: number, address: string, backlog: number): void {
  const listeningId = self._listeningId;

  dnsLookup(address, 0, (err: Error | null, addresses: LookupAddress[]) => {
    if (listeningId !== self._listeningId) {
      return;
    }
    if (err) {
      self.emit("error", err);
    } else {
      // tsn: filterOnlyValidAddress (skips IPv6 link-local addresses without a zone) — getaddrinfo's first is used
      const validAddress = addresses[0];
      const family = validAddress?.family || 4;

      listenInCluster(self, validAddress.address, port, family,
                      backlog, undefined);
    }
  });
}

function onconnection(handle: TCP, err: number, clientHandle: TCP | null): void {
  const self = handle.owner as Server;

  if (err) {
    self.emit("error", errnoException(err, "accept"));
    return;
  }

  const client = clientHandle as TCP;
  if (self.maxConnections != null && self._connections >= self.maxConnections) {
    // tsn: the 'drop' event's address details are not filled in
    self.emit("drop");
    client.close();
    return;
  }
  const socket = new Socket({
    handle: client,
    allowHalfOpen: self.allowHalfOpen,
    pauseOnCreate: self.pauseOnConnect,
    readable: true,
    writable: true,
    readableHighWaterMark: self.highWaterMark,
    writableHighWaterMark: self.highWaterMark,
  });

  if (self.noDelay) {
    socket.__kSetNoDelay = true;
    client.setNoDelay(true);
  }
  if (self.keepAlive) {
    socket.__kSetKeepAlive = true;
    socket.__kSetKeepAliveInitialDelay = self.keepAliveInitialDelay;
    client.setKeepAlive(true, self.keepAliveInitialDelay);
  }

  self._connections++;
  socket.server = self;
  socket._server = self;
  self.emit("connection", socket);
}

function emitServerCloseNT(self: Server): void {
  self.emit("close");
}

// ---------------------------------------------------------------------------------------------------------------
// lib/internal/stream_base_commons.js
// ---------------------------------------------------------------------------------------------------------------

// tsn: streamBaseState (a shared Int32Array the C++ side fills after each write)
let streamBaseState_kBytesWritten = 0;
let streamBaseState_kLastWriteWasAsync = 0;

// for handles that wrap TCP (lib/classes/tls.ts TLSWrap): the plaintext byte count of the last write
export function __streamBaseSetWritten(bytes: number, isAsync: boolean): void {
  streamBaseState_kBytesWritten = bytes;
  streamBaseState_kLastWriteWasAsync = isAsync ? 1 : 0;
}

export class WriteWrap {
  handle: TCP | null = null;
  oncomplete: ((req: WriteWrap, status: number) => void) | null = null;
  async: boolean = false;
  bytes: number = 0;
  buffer: Buffer | null = null;
  callback: StreamCallback | null = null;
  error: string | undefined = undefined;
}

export class ShutdownWrap {
  handle: TCP | null = null;
  oncomplete: ((req: ShutdownWrap) => void) | null = null;
  callback: StreamCallback | null = null;
}

export class ConnectWrap {
  oncomplete: ((status: number, handle: TCP, req: ConnectWrap, readable: boolean, writable: boolean) => void) | null = null;
  address: string = "";
  port: number = 0;
  localAddress: string | undefined = undefined;
  localPort: number | undefined = undefined;
  addressType: number = 0;
}

function handleWriteReq(req: WriteWrap, data: unknown, encoding: string): number {
  const handle = req.handle as TCP;

  // tsn: the original dispatches on the encoding to writeBuffer / writeLatin1String / writeUtf8String / ... natives;
  //      here strings are turned into Buffers first (Buffer.from does the same per-encoding conversion)
  if (encoding === "buffer") {
    const ret = handle.writeBuffer(req, data as Buffer);
    if (streamBaseState_kLastWriteWasAsync)
      req.buffer = data as Buffer;
    return ret;
  }
  const buffer = Buffer.from(data as string, encoding as BufferEncoding);
  const ret = handle.writeBuffer(req, buffer);
  if (streamBaseState_kLastWriteWasAsync)
    req.buffer = buffer;
  return ret;
}

function onWriteComplete(req: WriteWrap, status: number): void {
  const handle = req.handle as TCP;
  const stream = handle.owner as Socket | null;

  if (status < 0) {
    const error = errnoException(status, "write", req.error);
    if (typeof req.callback === "function") {
      req.callback(error);
      return;
    }

    if (stream) stream.destroy(error);
    return;
  }

  if (stream === null || stream.destroyed) {
    if (typeof req.callback === "function")
      req.callback(null);
    return;
  }

  stream.__kUpdateTimer();
  stream.__kAfterAsyncWrite();

  if (typeof req.callback === "function")
    req.callback(null);
}

function createWriteWrap(handle: TCP, callback: StreamCallback): WriteWrap {
  const req = new WriteWrap();

  req.handle = handle;
  req.oncomplete = onWriteComplete;
  req.async = false;
  req.bytes = 0;
  req.buffer = null;
  req.callback = callback;

  return req;
}

function writevGeneric(self: Socket, data: WritevChunk[], cb: StreamCallback): WriteWrap {
  const req = createWriteWrap(self._handle as TCP, cb);
  // tsn: the original passes the chunks (and encodings) to the native writev; here they are joined into one Buffer
  const bufs: Buffer[] = [];
  for (let i = 0; i < data.length; i++) {
    const entry = data[i];
    bufs.push(entry.chunk instanceof Buffer ? entry.chunk : Buffer.from(entry.chunk as string, entry.encoding as BufferEncoding));
  }
  const err = (req.handle as TCP).writeBuffer(req, Buffer.concat(bufs));

  afterWriteDispatched(req, err, cb);
  return req;
}

function writeGeneric(self: Socket, data: unknown, encoding: string, cb: StreamCallback): WriteWrap {
  const req = createWriteWrap(self._handle as TCP, cb);
  const err = handleWriteReq(req, data, encoding);

  afterWriteDispatched(req, err, cb);
  return req;
}

function afterWriteDispatched(req: WriteWrap, err: number, cb: StreamCallback): void {
  req.bytes = streamBaseState_kBytesWritten;
  req.async = !!streamBaseState_kLastWriteWasAsync;

  if (err !== 0) {
    cb(errnoException(err, "write", req.error));
    return;
  }

  if (!req.async && typeof req.callback === "function") {
    req.callback();
  }
}

// exported for handles that wrap TCP (lib/classes/tls.ts TLSWrap)
export function __onStreamRead(handle: TCP, nread: number, buf: Buffer | null): void {
  onStreamRead(handle, nread, buf);
}

function onStreamRead(handle: TCP, nread: number, buf: Buffer | null): void {
  const stream = handle.owner as Socket | null;
  if (stream === null) return;

  stream.__kUpdateTimer();

  if (nread > 0 && !stream.destroyed) {
    // tsn: the onread user-buffer option (kBuffer / kBufferCb / kBufferGen) is not supported
    const result = stream.push(buf);
    if (!result) {
      handle.reading = false;
      if (!stream.destroyed) {
        const err = handle.readStop();
        if (err)
          stream.destroy(errnoException(err, "read"));
      }
    }

    return;
  }

  if (nread === 0) {
    return;
  }

  if (nread !== UV_EOF) {
    stream.destroy(errnoException(nread, "read"));
    return;
  }

  // tsn: stream[kMaybeDestroy] is only defined by TLS / HTTP/2 sockets
  if (!(stream._readableState as ReadableState).endEmitted) {
    stream.push(null);
    stream.read(0);
  }
}

function setStreamTimeout(self: Socket, msecs: number, callback?: () => void): Socket {
  if (self.destroyed)
    return self;

  self.timeout = msecs;

  // getTimerDuration(msecs, 'msecs')
  if (!(msecs >= 0) || msecs > 2147483647) {
    throw codedRangeError("ERR_OUT_OF_RANGE", `The value of "msecs" is out of range. It must be >= 0 && <= 2147483647. Received ${msecs}`);
  }

  if (msecs === 0) {
    self.__kTimeoutMs = 0;
    if (self.__kTimeout !== null) self.__kTimeout.disarm();
    if (callback !== undefined) {
      self.removeListener("timeout", callback);
    }
  } else {
    self.__armTimeout(msecs);

    if (callback !== undefined) {
      self.once("timeout", callback);
    }
  }
  return self;
}

// ---------------------------------------------------------------------------------------------------------------
// tsn: the handle (Node's C++ tcp_wrap / pipe_wrap / stream_wrap), not ported
// ---------------------------------------------------------------------------------------------------------------
// One TCP or Unix-domain socket. Reads, writes, connect and accept are non-blocking on the descriptor; readiness comes
// from the event loop's poll (__setWatch registers what the handle currently waits for: POLLIN while reading /
// listening, POLLOUT while connecting or while queued bytes remain; nothing while idle, which — like an inactive libuv
// handle — does not keep the process alive). Completion callbacks run from that poll step, as libuv delivers them.

const POLLIN = 1; // TSN2_IO_R
const POLLOUT = 2; // TSN2_IO_W
const EAGAIN = isDarwin ? 35 : 11;
const EINPROGRESS = isDarwin ? 36 : 115;

class QueuedWrite {
  data: Buffer;
  off: number = 0;
  req: WriteWrap;
  constructor(data: Buffer, req: WriteWrap) {
    this.data = data;
    this.req = req;
  }
}

let sharedReadBuf: Buffer | null = null;
let sharedReadInUse = false;

export class TCP {
  fd: number = -1;
  declare isPipe: boolean;
  declare isServer: boolean;
  // the Socket / Server owning the handle (Node: handle[owner_symbol])
  owner: Socket | Server | null = null;
  reading: boolean = false;
  bytesRead: number = 0;
  bytesWritten: number = 0;
  writeQueueSize: number = 0;
  onconnection: ((handle: TCP, err: number, client: TCP | null) => void) | null = null;
  __httpConsume: ((buf: Buffer, len: number) => void) | null = null;
  __httpOnData: Listener | null = null;
  __refed: boolean = true;
  __closed: boolean = false;
  __wq: QueuedWrite[] = [];
  __shutdownReq: ShutdownWrap | null = null;
  __connectReq: ConnectWrap | null = null;
  __listening: boolean = false;
  __bindHost: string = "";
  __bindPort: number = 0;
  __bound: boolean = false;
  __unixPath: string | null = null;
  __watch: number = -1;
  __events: number = 0;
  // the async context the handle was made in, which its callbacks run in (Node's AsyncWrap; an accepted one is made by the loop)
  __actx: unknown = __tsn2_actx_get();

  constructor(isPipe: boolean, isServer: boolean, fd?: number) {
    this.isPipe = isPipe;
    this.isServer = isServer;
    if (fd !== undefined) this.fd = fd;
  }

  // what the descriptor should be watched for now (an fd watcher of the loop, ref'd unless unref() was called; none while
  // idle, which like an inactive libuv handle does not keep the process alive)
  __update(): void {
    if (this.fd < 0 || this.__closed) return;
    let ev = 0;
    if (this.__connectReq !== null) ev |= POLLOUT;
    else {
      if (this.reading || this.__listening) ev |= POLLIN;
      if (this.__wq.length > 0 || this.__shutdownReq !== null) ev |= POLLOUT;
    }
    this.__setWatch(ev);
  }

  __setWatch(ev: number): void {
    if (ev === 0) {
      if (this.__watch >= 0) {
        __tsn2_io_unwatch(this.__watch);
        this.__watch = -1;
      }
      this.__events = 0;
      return;
    }
    if (this.__watch < 0) {
      const ctx = __tsn2_actx_set(this.__actx);
      const h = __tsn2_io_watch(this.fd, ev, (_e: number) => this.__onPoll());
      __tsn2_actx_set(ctx);
      if (h < 0) return;
      this.__watch = h;
      if (!this.__refed) __tsn2_io_ref(h, false);
    } else if (ev !== this.__events) {
      __tsn2_io_modify(this.__watch, ev);
    }
    this.__events = ev;
  }

  __onPoll(): void {
    if (this.fd < 0 || this.__closed) return;
    if (this.__connectReq !== null) {
      this.__checkConnect();
      return;
    }
    if (this.__listening) {
      this.__accept();
      return;
    }
    if (this.__wq.length > 0) this.__flush();
    else if (this.__shutdownReq !== null) this.__afterWrites();
    if (this.reading && !this.__closed) this.__readOnce();
    this.__update();
  }

  readStart(): number {
    this.reading = true;
    this.__update();
    return 0;
  }

  readStop(): number {
    this.reading = false;
    this.__update();
    return 0;
  }

  // one read (at most 64 KiB, as libuv's default allocation): data, EOF or an error goes to onStreamRead
  __readOnce(): void {
    let rbuf: Buffer;
    let borrowed = false;
    if (!sharedReadInUse) {
      if (sharedReadBuf === null) sharedReadBuf = Buffer.allocUnsafeSlow(65536);
      rbuf = sharedReadBuf;
      sharedReadInUse = true;
      borrowed = true;
    } else {
      rbuf = Buffer.allocUnsafeSlow(65536);
    }
    const n = __tsn2_fd_read_nb(this.fd, rbuf, 0, 65536);
    if (n > 0) {
      this.bytesRead += n;
      const httpConsume = this.__httpConsume;
      if (httpConsume !== null) {
        const stream = this.owner as Socket | null;
        if (stream !== null && !stream.destroyed) {
          const rs = stream._readableState as ReadableState;
          if (
            stream.readableFlowing === true &&
            !stream._paused &&
            rs.length === 0 &&
            !rs.sync &&
            !rs.ended &&
            rs.erroredValue === null &&
            rs.decoderValue === null &&
            rs.pipes.length === 0 &&
            stream._events.data === this.__httpOnData &&
            stream._events.readable === undefined
          ) {
            rs.dataEmitted = true;
            stream._unrefTimer();
            try {
              httpConsume(rbuf, n);
            } finally {
              if (borrowed) sharedReadInUse = false;
            }
            return;
          }
        }
      }
      let chunk: Buffer;
      if (n === 65536) {
        chunk = rbuf;
        if (borrowed) {
          sharedReadBuf = null;
          sharedReadInUse = false;
          borrowed = false;
        }
      } else {
        chunk = Buffer.allocUnsafe(n);
        __tsn2_bytes_copy(chunk, 0, rbuf, 0, n);
        if (borrowed) {
          sharedReadInUse = false;
          borrowed = false;
        }
      }
      onStreamRead(this, n, chunk);
      return;
    }
    if (borrowed) sharedReadInUse = false;
    const e = -n;
    if (e === EAGAIN) return;
    if (e === 0) {
      // EOF: libuv stops reading after UV_EOF
      this.reading = false;
      this.__update();
      onStreamRead(this, UV_EOF, null);
      return;
    }
    this.reading = false;
    this.__update();
    onStreamRead(this, -e, null);
  }

  // StreamBase::WriteBuffer: write now as much as the kernel takes; the rest is queued and completes later (async)
  writeBuffer(req: WriteWrap, data: Buffer): number {
    streamBaseState_kBytesWritten = data.length;
    if (this.__wq.length === 0) {
      let off = 0;
      while (off < data.length) {
        const r = __tsn2_sock_write(this.fd, data, off, data.length - off);
        if (r < 0) {
          if (-r === EAGAIN) break;
          streamBaseState_kLastWriteWasAsync = 0;
          return r;
        }
        off += r;
      }
      this.bytesWritten += off;
      if (off === data.length) {
        streamBaseState_kLastWriteWasAsync = 0;
        return 0;
      }
      const q = new QueuedWrite(data, req);
      q.off = off;
      this.__wq.push(q);
    } else {
      this.__wq.push(new QueuedWrite(data, req));
    }
    this.writeQueueSize += data.length;
    streamBaseState_kLastWriteWasAsync = 1;
    this.__update();
    return 0;
  }

  __flush(): void {
    while (this.__wq.length > 0) {
      const q = this.__wq[0];
      const r = __tsn2_sock_write(this.fd, q.data, q.off, q.data.length - q.off);
      if (r < 0) {
        if (-r === EAGAIN) return;
        // the write fails: this and every queued write complete with the error (libuv's uv__write_callbacks)
        const wq = this.__wq;
        this.__wq = [];
        this.writeQueueSize = 0;
        for (const w of wq) {
          if (w.req.oncomplete) w.req.oncomplete(w.req, r);
        }
        this.__afterWrites();
        return;
      }
      q.off += r;
      this.bytesWritten += r;
      this.writeQueueSize -= r;
      if (q.off < q.data.length) return;
      this.__wq.shift();
      if (q.req.oncomplete) q.req.oncomplete(q.req, 0);
      if (this.__closed) return;
    }
    this.__afterWrites();
  }

  // a shutdown waits for the queued writes (uv_shutdown)
  __afterWrites(): void {
    const sr = this.__shutdownReq;
    if (sr !== null && this.__wq.length === 0) {
      this.__shutdownReq = null;
      __tsn2_sock_shutdown(this.fd, 1);
      if (sr.oncomplete) sr.oncomplete(sr);
    }
  }

  // uv_shutdown: done once the queued writes are out and the descriptor is writable (the next poll)
  shutdown(req: ShutdownWrap): number {
    if (this.fd < 0) return UV_ENOTCONN;
    this.__shutdownReq = req;
    this.__update();
    return 0;
  }

  // uv_close: stop watching, close the descriptor; the callback runs on a later loop turn (libuv's close phase)
  close(cb?: () => void): void {
    if (this.__closed) return;
    this.__closed = true;
    this.__httpConsume = null;
    this.__httpOnData = null;
    if (this.fd >= 0) {
      this.__setWatch(0);
      __tsn2_fd_close(this.fd);
      this.fd = -1;
    }
    if (this.__unixPath !== null) {
      try {
        __tsn2_fs_unlink(this.__unixPath);
      } catch {
        // already gone
      }
      this.__unixPath = null;
    }
    const wq = this.__wq;
    this.__wq = [];
    this.writeQueueSize = 0;
    const cr = this.__connectReq;
    this.__connectReq = null;
    // the close callback runs in the loop turn's close phase (rt/tsn2_net.h __tsn2_close_cb)
    const ctx = __tsn2_actx_set(this.__actx);
    __tsn2_close_cb(() => {
      // pending requests complete with UV_ECANCELED (uv__stream_destroy)
      for (const w of wq) if (w.req.oncomplete) w.req.oncomplete(w.req, UV_ECANCELED);
      if (cr !== null && cr.oncomplete) cr.oncomplete(UV_ECANCELED, this, cr, false, false);
      if (cb) cb();
    });
    __tsn2_actx_set(ctx);
  }

  // close with RST (uv_tcp_close_reset)
  reset(cb: () => void): number {
    if (this.fd >= 0) __tsn2_sock_set_linger0(this.fd);
    this.close(cb);
    return 0;
  }

  bind(address: string, port: number): number {
    this.__bindHost = address;
    this.__bindPort = port;
    this.__bound = true;
    return 0;
  }

  bind6(address: string, port: number): number {
    // tsn: the listening native binds and listens in one step; binding "::" can fail (no IPv6): try it here so
    //      createServerHandle's fallback to IPv4 works like libuv's bind6
    if (this.isServer && address === DEFAULT_IPV6_ADDR) {
      const fd = __tsn2_tcp_listen(address, port, 1);
      if (fd < 0) return fd;
      __tsn2_fd_close(fd);
    }
    return this.bind(address, port);
  }

  listen(backlog: number): number {
    let fd: number;
    if (this.isPipe) {
      fd = __tsn2_unix_listen(this.__bindHost, backlog);
      if (fd >= 0) this.__unixPath = this.__bindHost.length > 0 && this.__bindHost.charCodeAt(0) !== 0 ? this.__bindHost : null;
    } else {
      fd = __tsn2_tcp_listen(this.__bindHost, this.__bindPort, backlog);
    }
    if (fd < 0) return fd;
    this.fd = fd;
    this.__listening = true;
    this.__update();
    return 0;
  }

  __accept(): void {
    for (;;) {
      if (!this.__listening || this.__closed) return;
      const fd = __tsn2_sock_accept(this.fd);
      if (fd < 0) {
        const no = -fd;
        if (no === EAGAIN) return;
        if (no === 24 /* EMFILE */ || no === 23 /* ENFILE */) {
          // out of descriptors: stop accepting for a while (libuv keeps a spare descriptor for this case)
          this.__setWatch(0);
          setTimeout(() => this.__update(), 100);
          return;
        }
        if (this.onconnection) this.onconnection(this, fd, null);
        return;
      }
      const client = new TCP(this.isPipe, false, fd);
      client.__actx = undefined;
      if (this.onconnection) this.onconnection(this, 0, client);
    }
  }

  connect(req: ConnectWrap, address: string, port: number): number {
    const fd = __tsn2_tcp_connect(address, port);
    if (fd < 0) return fd;
    this.fd = fd;
    this.__connectReq = req;
    this.__update();
    return 0;
  }

  connectPipe(req: ConnectWrap, path: string): number {
    const fd = __tsn2_unix_connect(path);
    if (fd < 0) {
      // libuv reports a failed pipe connect through the callback, not synchronously
      setTimeout(() => {
        if (req.oncomplete) req.oncomplete(fd, this, req, false, false);
      }, 0);
      return 0;
    }
    this.fd = fd;
    this.__connectReq = req;
    this.__update();
    return 0;
  }

  __checkConnect(): void {
    const req = this.__connectReq as ConnectWrap;
    const r = __tsn2_sock_check(this.fd);
    if (r === -EAGAIN || r === -EINPROGRESS) return; // still connecting
    this.__connectReq = null;
    this.__update();
    if (req.oncomplete) req.oncomplete(r, this, req, true, true);
  }

  getsockname(out: AddressInfo): number {
    return this.__addr(out, 0);
  }

  getpeername(out: AddressInfo): number {
    return this.__addr(out, 1);
  }

  __addr(out: AddressInfo, what: number): number {
    if (this.fd < 0) return UV_EBADF;
    const a = __tsn2_sock_addr(this.fd, what);
    if (a.length === 3) {
      out.address = a[0];
      out.family = a[1];
      out.port = Number(a[2]);
      return 0;
    }
    return UV_EINVAL;
  }

  setNoDelay(on: boolean): number {
    if (this.fd < 0 || this.isPipe) return 0;
    return __tsn2_sock_set_nodelay(this.fd, on);
  }

  setKeepAlive(on: boolean, delay: number): number {
    if (this.fd < 0 || this.isPipe) return 0;
    return __tsn2_sock_set_keepalive(this.fd, on, delay);
  }

  ref(): void {
    this.__refed = true;
    if (this.__watch >= 0) __tsn2_io_ref(this.__watch, true);
  }

  unref(): void {
    this.__refed = false;
    if (this.__watch >= 0) __tsn2_io_ref(this.__watch, false);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// tsn: handles on existing descriptors (Node's createHandle + Pipe / TCP open, and the base of TTYWrap)
// ---------------------------------------------------------------------------------------------------------------
const handleTypes = ["TTY", "FILE", "PIPE", "TCP", "UDP", "UNKNOWN"];
// internalBinding('util').guessHandleType (uv_guess_handle)
export function guessHandleType(fd: number): string {
  return handleTypes[__tsn2_guess_handle(fd)];
}

// A stream handle opened on a descriptor the program already has. As libuv's uv__stream_close, closing it does not close
// descriptors 0..2. Writes to 1 / 2 (process.stdout / stderr on a pipe) and to a handle made blocking (setBlocking(true):
// a terminal) are synchronous and come after what console.log buffered; other writes are TCP's (non-blocking, queued).
export class FdHandle extends TCP {
  __blocking: boolean = false;
  constructor(fd: number, isPipe: boolean) {
    super(isPipe, false, fd);
  }
  setBlocking(on: boolean): number {
    const r = __tsn2_set_blocking(this.fd, on);
    if (r === 0) this.__blocking = on;
    return r;
  }
  writeBuffer(req: WriteWrap, data: Buffer): number {
    if (!this.__blocking && this.fd !== 1 && this.fd !== 2) return super.writeBuffer(req, data);
    streamBaseState_kBytesWritten = data.length;
    streamBaseState_kLastWriteWasAsync = 0;
    const r = __tsn2_stdio_write(this.fd, data);
    if (r < 0) return r;
    this.bytesWritten += data.length;
    return 0;
  }
  close(cb?: () => void): void {
    if (this.fd >= 0 && this.fd <= 2) {
      this.__setWatch(0);
      this.fd = -1;
    }
    super.close(cb);
  }
}

function createFdHandle(fd: unknown): FdHandle {
  if (typeof fd !== "number") throw invalidArgType("fd", "number", fd);
  if (!Number.isInteger(fd)) throw codedRangeError("ERR_OUT_OF_RANGE", `The value of "fd" is out of range. It must be an integer. Received ${fd}`);
  if (fd < 0 || fd > 2147483647) throw codedRangeError("ERR_OUT_OF_RANGE", `The value of "fd" is out of range. It must be >= 0 && <= 2147483647. Received ${fd}`);
  const type = guessHandleType(fd);
  if (type === "PIPE") return new FdHandle(fd, true);
  if (type === "TCP") return new FdHandle(fd, false);
  throw codedTypeError("ERR_INVALID_FD_TYPE", `Unsupported fd type: ${type}`);
}
