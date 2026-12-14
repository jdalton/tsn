// Node's child_process module for v2: the synchronous API (spawnSync, execSync, execFileSync) with Node's result and error
// shapes (lib/child_process.js; the result object's key order is that of src/spawn_sync.cc). One function per API, options
// judged by value. The asynchronous API (spawn, exec, execFile) runs on the event loop: rt/tsn2_fdio.h natives
// (tsn2_io_watch / tsn2_child_watch) and the fd streams of internal/fdstream.ts. Sync natives: rt/tsn2_proc.h.
import { Buffer } from "./buffer.ts";
import { constants as osConstants } from "./os.ts";
import process from "./process.ts";
import { pathFromFileURL } from "./internal/file_url.ts";
import { validateObject } from "./internal/validators.ts";
import { AbortError, codedError, codedTypeError, describeReceived, invalidArgType, invalidArgValue, codedRangeError, validateAbortSignal } from "./internal/errors.ts";
import { EventEmitter, addAbortListener } from "./events.ts";
import { PipeReadable, PipeWritable, SocketDuplex, uvError } from "./internal/fdstream.ts";

declare function __tsn2_spawn_sync(nt: unknown, file: string, args: string[], env: string[], cwd: string, modes: number[], input: unknown, timeout: number, killSignal: number, maxBuffer: number): any[];
declare function __tsn2_errname(no: number): string;
declare function __tsn2_write_bytes(fd: number, b: unknown): number;
declare function __tsn2_dead_pipe(writer: boolean): number;
declare function __tsn2_spawn(file: string, args: string[], env: string[], cwd: string, modes: number[], detached: boolean): number[];
declare function __tsn2_child_watch(pid: number, cb: (code: number | null, signal: number) => void): number;
declare function __tsn2_child_ref(h: number, ref: boolean): void;
declare function __tsn2_kill(pid: number, sig: number): number;
declare function __tsn2_unsupported(what: string): never;

const kMaxBuffer = 1024 * 1024;

function notSupported(what: string): never {
  return __tsn2_unsupported(what);
}

function signalName(n: number): string {
  const s = osConstants.signals;
  for (const k of Object.keys(s)) if (s[k] === n) return k;
  return "SIG" + n;
}
function signalNumber(sig: unknown): number {
  if (sig === undefined || sig === null) return 15;
  if (typeof sig === "number") {
    if ((sig | 0) !== sig) throw invalidArgType("signal", "number", sig);
    for (const k of Object.keys(osConstants.signals)) if (osConstants.signals[k] === sig) return sig;
    const e = new TypeError(`Unknown signal: ${sig}`) as TypeError & { code: string };
    e.code = "ERR_UNKNOWN_SIGNAL";
    throw e;
  }
  if (typeof sig === "string") {
    const n = osConstants.signals[sig.toUpperCase()];
    if (n !== undefined) return n;
    const e = new TypeError(`Unknown signal: ${sig}`) as TypeError & { code: string };
    e.code = "ERR_UNKNOWN_SIGNAL";
    throw e;
  }
  throw invalidArgType("options.killSignal", "string or number", sig);
}

// child environment: KEY=VALUE for each own key whose value is not undefined
function envPairs(env: unknown): string[] {
  const e = (env === undefined || env === null ? process.env : env) as Record<string, unknown>;
  const out: string[] = [];
  for (const k of Object.keys(e)) {
    const v = e[k];
    if (v !== undefined) out.push(k + "=" + String(v));
  }
  return out;
}

// stdio: how descriptors are connected (-1 IPC, 0 pipe, 1 ignore, 2 inherit, 3 + n the parent's descriptor n)
function ioMode(v: unknown, i: number): number {
  if (v === undefined || v === null || v === "pipe" || v === "overlapped") return 0;
  if (v === "ignore") return 1;
  if (v === "inherit" || v === i) return 2;
  if (typeof v === "number" && Number.isInteger(v) && v >= 0) return 3 + v;
  // a stream with an underlying descriptor (process.stdin / stdout / stderr, fs streams, sockets)
  if (typeof v === "object" && typeof (v as { fd?: unknown }).fd === "number" && (v as { fd: number }).fd >= 0) {
    const fd = (v as { fd: number }).fd;
    return fd === i ? 2 : 3 + fd;
  }
  return notSupported(`child_process stdio entry ${typeof v === "string" ? JSON.stringify(v) : typeof v}`);
}
function stdioModes(stdio: unknown, sync: boolean): number[] {
  if (stdio === undefined || stdio === null) return [0, 0, 0];
  if (typeof stdio === "string") {
    if (stdio !== "pipe" && stdio !== "overlapped" && stdio !== "ignore" && stdio !== "inherit") throw invalidArgValue("stdio", stdio);
    const m = ioMode(stdio, -1);
    return [m, m, m];
  }
  if (Array.isArray(stdio)) {
    const m: number[] = [];
    for (let i = 0; i < 3 || i < stdio.length; i++) {
      const entry = stdio[i];
      if (entry === "ipc") {
        if (sync) throw codedError("ERR_IPC_SYNC_FORK", "IPC cannot be used with synchronous forks");
        if (m.includes(-1)) throw codedError("ERR_IPC_ONE_PIPE", "Child process can have only one IPC pipe");
        m.push(-1);
      } else m.push(i >= 3 && entry == null ? 1 : ioMode(entry, i));
    }
    if (sync && m.some((x, i) => i >= 3 && x !== 1)) notSupported("child_process spawnSync stdio beyond fd 2");
    return m;
  }
  throw invalidArgValue("stdio", stdio);
}

function inputBytes(input: unknown): unknown {
  if (input === undefined || input === null) return undefined;
  if (typeof input === "string") return Buffer.from(input);
  if (ArrayBuffer.isView(input)) return input;
  throw invalidArgType("options.stdio[0]", "Buffer, TypedArray, DataView or string", input);
}

interface Normalized {
  file: string;
  args: string[]; // without argv0
  shellCmd: string | undefined;
}
// options.shell: run `command args...` through /bin/sh -c (or the given shell)
function normalizeSpawn(file: unknown, args: unknown, options: Record<string, unknown>): Normalized {
  if (typeof file !== "string") throw invalidArgType("file", "string", file);
  if (file.length === 0) throw invalidArgValue("file", file, "cannot be empty");
  const list: string[] = [];
  if (args !== undefined && args !== null) {
    if (!Array.isArray(args)) throw invalidArgType("args", "object", args);
    for (const a of args) list.push(String(a));
  }
  const shell = options.shell;
  if (shell !== undefined && shell !== false && shell !== null) {
    const cmd = [file, ...list].join(" ");
    return { file: typeof shell === "string" ? shell : "/bin/sh", args: ["-c", cmd], shellCmd: cmd };
  }
  return { file, args: list, shellCmd: undefined };
}

function checkOptions(options: Record<string, unknown>): void {
  if (options.uid !== undefined || options.gid !== undefined) notSupported("child_process uid / gid options");
  if (options.cwd !== undefined && options.cwd !== null && typeof options.cwd !== "string") {
    // a URL (Node's isURL: an object with href and protocol)
    const u = options.cwd as { href?: unknown; protocol?: unknown };
    if (typeof u === "object" && typeof u.href === "string" && typeof u.protocol === "string") options.cwd = pathFromFileURL(options.cwd as { protocol: string; hostname: string; pathname: string });
    else throw invalidArgType("options.cwd", "string or an instance of Buffer or URL", options.cwd);
  }
  if (options.timeout !== undefined && options.timeout !== null && (typeof options.timeout !== "number" || options.timeout < 0 || (options.timeout | 0) !== options.timeout && options.timeout !== Infinity)) {
    throw invalidArgType("options.timeout", "number", options.timeout);
  }
}

const ETIMEDOUT_NO = process.platform === "darwin" ? 60 : 110;
const ENOBUFS_NO = process.platform === "darwin" ? 55 : 105;
function errnoError(errno: number, syscall: string, file: string, spawnargs: string[]): Error {
  const code = errno === ETIMEDOUT_NO ? "ETIMEDOUT" : errno === ENOBUFS_NO ? "ENOBUFS" : __tsn2_errname(errno);
  const e = new Error(`${syscall} ${code}`) as Error & Record<string, unknown>;
  e.errno = -errno;
  e.code = code;
  e.syscall = syscall;
  e.path = file;
  e.spawnargs = spawnargs;
  return e;
}

function runSync(n: Normalized, options: Record<string, unknown>): Record<string, unknown> {
  checkOptions(options);
  const modes = stdioModes(options.stdio, true);
  const maxBuffer = options.maxBuffer === undefined || options.maxBuffer === null ? kMaxBuffer : Number(options.maxBuffer);
  const timeout = options.timeout === undefined || options.timeout === null || options.timeout === Infinity ? 0 : Number(options.timeout);
  const argv0 = typeof options.argv0 === "string" ? options.argv0 : n.file;
  const r = __tsn2_spawn_sync(Buffer, n.file, [argv0, ...n.args], envPairs(options.env), typeof options.cwd === "string" ? options.cwd : "",
    modes, inputBytes(options.input), timeout, signalNumber(options.killSignal), maxBuffer === Infinity ? 0 : maxBuffer);
  const syscall = "spawnSync " + n.file;
  const result: Record<string, unknown> = {};
  if (r[3] !== 0) {
    result.error = errnoError(r[3], syscall, n.file, n.args.slice());
    result.status = null;
    result.signal = null;
    result.output = null;
    result.pid = 0;
    result.stdout = null;
    result.stderr = null;
    return result;
  }
  if (r[4] !== 0) result.error = errnoError(ETIMEDOUT_NO, syscall, n.file, n.args.slice());
  else if (r[5] !== 0) result.error = errnoError(ENOBUFS_NO, syscall, n.file, n.args.slice());
  result.status = r[2] > 0 ? null : r[1];
  result.signal = r[2] > 0 ? signalName(r[2]) : null;
  const enc = options.encoding;
  const conv = (b: unknown): unknown => (b === undefined ? null : typeof enc === "string" && enc !== "buffer" ? (b as Buffer).toString(enc) : b);
  const output = [null, conv(r[6]), conv(r[7])];
  result.output = output;
  result.pid = r[0];
  result.stdout = output[1];
  result.stderr = output[2];
  return result;
}

function optionsOf(v: unknown): Record<string, unknown> {
  if (v === undefined || v === null) return {};
  if (typeof v !== "object") throw invalidArgType("options", "object", v);
  return { ...(v as Record<string, unknown>) };
}

// spawnSync(command[, args][, options])
export function spawnSync(command: string, args?: unknown, options?: unknown): any {
  let a = args, o = options;
  if (a !== undefined && a !== null && !Array.isArray(a)) {
    o = a;
    a = undefined;
  }
  const opts = optionsOf(o);
  return runSync(normalizeSpawn(command, a, opts), opts);
}

// Node's checkExecSyncError: the spawn error (with the result's fields), or "Command failed" for a non-zero status
function checkExecSyncError(ret: Record<string, unknown>, label: string): Error | undefined {
  if (ret.error !== undefined) {
    const err = ret.error as Error & Record<string, unknown>;
    Object.assign(err, ret);
    return err;
  }
  if (ret.status !== 0) {
    let msg = "Command failed: " + label;
    const se = ret.stderr as { length: number; toString(): string } | null;
    if (se && se.length > 0) msg += "\n" + se.toString();
    const err = new Error(msg) as Error & Record<string, unknown>;
    Object.assign(err, ret);
    return err;
  }
  return undefined;
}

function writeInherited(ret: Record<string, unknown>): void {
  const se = ret.stderr;
  if (se === null || se === undefined) return;
  if (typeof se === "string") process.stderr.write(se);
  else __tsn2_write_bytes(2, se);
}

// execSync(command[, options]): through /bin/sh -c (or options.shell); throws on failure; returns stdout
export function execSync(command: string, options?: unknown): any {
  if (typeof command !== "string") throw invalidArgType("command", "string", command);
  const opts = optionsOf(options);
  const inheritStderr = !opts.stdio;
  const shell = typeof opts.shell === "string" ? opts.shell : "/bin/sh";
  opts.shell = undefined;
  const ret = runSync({ file: shell, args: ["-c", command], shellCmd: command }, opts);
  if (inheritStderr) writeInherited(ret);
  const err = checkExecSyncError(ret, command);
  if (err) throw err;
  return ret.stdout;
}

// execFileSync(file[, args][, options]): throws on failure; returns stdout
export function execFileSync(file: string, args?: unknown, options?: unknown): any {
  let a = args, o = options;
  if (a !== undefined && a !== null && !Array.isArray(a)) {
    o = a;
    a = undefined;
  }
  const opts = optionsOf(o);
  const inheritStderr = !opts.stdio;
  const n = normalizeSpawn(file, a, opts);
  const ret = runSync(n, opts);
  if (inheritStderr) writeInherited(ret);
  const errArgs = [typeof opts.argv0 === "string" ? opts.argv0 : file];
  if (Array.isArray(a)) for (const x of a) errArgs.push(String(x));
  const err = checkExecSyncError(ret, errArgs.join(" "));
  if (err) throw err;
  return ret.stdout;
}

// ---- the asynchronous API (lib/internal/child_process.js, lib/child_process.js) on the event loop ----
// ChildProcess: pid, stdin (PipeWritable), stdout / stderr (PipeReadable), stdio, exitCode / signalCode, killed, spawnfile,
// spawnargs; events spawn, exit, close (after exit and every output pipe closed), error. From fd 3 on a
// pipe is a Duplex (SocketDuplex). An IPC slot belongs to the channel and is null in stdio.
export class ChildProcess extends EventEmitter {
  pid: number | undefined = undefined;
  stdin: PipeWritable | null = null;
  stdout: PipeReadable | null = null;
  stderr: PipeReadable | null = null;
  stdio: (PipeReadable | PipeWritable | SocketDuplex | null)[] = [null, null, null];
  exitCode: number | null = null;
  signalCode: string | null = null;
  killed: boolean = false;
  connected: boolean = false;
  declare channel: Control | null | undefined;
  declare send: (message?: unknown, handle?: unknown, options?: unknown, callback?: unknown) => boolean;
  declare disconnect: () => void;
  spawnfile: string = "";
  spawnargs: string[] = [];
  __exited: boolean = false;
  // reaped, with "exit" held back for output still to be read: Node's child is a zombie then, so kill() still succeeds
  __reaped: boolean = false;
  __closesNeeded: number = 1;
  __closesGot: number = 0;
  __waits: number = 0;
  // the loop's child watcher, -1 when there is none
  __watch: number = -1;

  constructor() {
    super();
  }

  kill(sig?: unknown): boolean {
    const signal = sig === 0 ? 0 : signalNumber(sig === undefined ? "SIGTERM" : sig);
    if (this.__reaped && !this.__exited) {
      this.killed = true;
      return true;
    }
    if (this.pid !== undefined && !this.__exited) {
      const err = __tsn2_kill(this.pid, signal);
      if (err === 0) {
        this.killed = true;
        return true;
      }
      if (err === -3) {
        // ESRCH: the process is already gone
      } else if (err === -22 || err === -38) {
        throw uvError(-err, "kill");
      } else {
        this.emit("error", uvError(-err, "kill"));
      }
    }
    return false;
  }

  ref(): void {
    if (this.__watch >= 0) __tsn2_child_ref(this.__watch, true);
  }
  unref(): void {
    if (this.__watch >= 0) __tsn2_child_ref(this.__watch, false);
  }
}

// Port of Node 24.22.2 lib/internal/child_process.js (Control, setupChannel) and
// lib/internal/child_process/serialization.js (json). SocketDuplex supplies the non-blocking write queue,
// the UTF-8 StringDecoder (setEncoding) and the fd watcher. The channel owns one close count, like an output pipe.
class Control extends EventEmitter {
  constructor(private socket: SocketDuplex) {
    super();
  }
  get fd(): number { return this.socket.__fd; }
  ref(): void { this.socket.__setRef(true); }
  unref(): void { this.socket.__setRef(false); }
}

function setupChannel(cp: ChildProcess, fd: number): SocketDuplex {
  const socket = new SocketDuplex(fd);
  cp.channel = new Control(socket);
  cp.connected = true;
  cp.__closesNeeded++;

  // Messages arriving before the first listener wait until newListener has finished adding it.
  let pending: unknown[] = [];
  function onListener(event: string): void {
    if (event !== "message" || !pending.length) return;
    process.nextTick(() => {
      if (!cp.channel || !cp.listenerCount("message")) return;
      const messages = pending;
      pending = [];
      for (const message of messages) cp.emit("message", message, undefined);
    });
  }
  cp.on("newListener", onListener);
  function emitMessage(message: unknown): void {
    const cmd = message !== null && typeof message === "object" ? (message as { cmd?: unknown }).cmd : undefined;
    if (typeof cmd === "string" && cmd.length > 5 && cmd.startsWith("NODE_")) {
      if (cmd === "NODE_HANDLE") {
        socket.destroy(codedError("ERR_TSN_UNSUPPORTED", "child_process IPC handle transfer"));
        return;
      }
      cp.emit("internalMessage", message, undefined);
    } else if (cp.listenerCount("message")) cp.emit("message", message, undefined);
    else pending.push(message);
  }

  // Node's JSON IPC does not wait for the peer to drain outstanding writes on disconnect.
  // The socket close notification can come later, after cancelled writes have completed.
  const parts: string[] = [];
  let disconnected = false;
  function onDisconnect(): void {
    if (disconnected) return;
    disconnected = true;
    cp.connected = false;
    cp.channel = null;
    pending = [];
    parts.length = 0;
    cp.removeListener("newListener", onListener);
    cp.emit("disconnect");
  }
  function finish(): void {
    socket.destroy();
    onDisconnect();
  }
  cp.disconnect = () => {
    if (!cp.connected) {
      cp.emit("error", codedError("ERR_IPC_DISCONNECTED", "IPC channel is already disconnected"));
      return;
    }
    cp.connected = false;
    cp.channel = null;
    if (!parts.length) process.nextTick(finish);
  };
  socket.setEncoding("utf8");
  socket.on("data", (chunk: string) => {
    if (!cp.connected && !parts.length) return;
    const lines = chunk.split("\n");
    const count = lines.length - 1;
    if (count > 0) {
      if (parts.length) {
        lines[0] = parts.join("") + lines[0];
        parts.length = 0;
      }
      try {
        for (let i = 0; i < count; i++) process.nextTick(emitMessage, JSON.parse(lines[i]));
      } catch (err) {
        socket.destroy(err as Error);
        return;
      }
      if (!cp.connected) {
        process.nextTick(finish);
        return;
      }
    }
    if (lines[count].length) parts.push(lines[count]);
  });
  socket.on("error", (err: Error & { syscall?: string; code?: string }) => {
    // Queued writes complete separately. A reset on read means the child went away.
    if (err.syscall !== "write" && err.code !== "ECONNRESET") cp.emit("error", err);
  });
  socket.on("close", () => {
    onDisconnect();
    maybeClose(cp);
  });
  cp.send = (message?: unknown, handle?: unknown, options?: unknown, callback?: unknown): boolean => {
    if (typeof handle === "function") {
      callback = handle;
      handle = undefined;
      options = undefined;
    } else if (typeof options === "function") {
      callback = options;
      options = undefined;
    } else if (options !== undefined) validateObject(options, "options");

    const cb = typeof callback === "function" ? callback as (e: Error | null) => void : undefined;
    if (!cp.connected) {
      const err = codedError("ERR_IPC_CHANNEL_CLOSED", "Channel closed");
      if (cb) process.nextTick(cb, err);
      else process.nextTick(() => cp.emit("error", err));
      return false;
    }
    if (message === undefined) throw codedTypeError("ERR_MISSING_ARGS", 'The "message" argument must be specified');
    if (typeof message !== "string" && typeof message !== "object" && typeof message !== "number" && typeof message !== "boolean")
      throw codedTypeError("ERR_INVALID_ARG_TYPE", 'The "message" argument must be one of type string, object, number, or boolean. ' + describeReceived(message));
    if (handle) throw codedTypeError("ERR_INVALID_HANDLE_TYPE", "This handle type cannot be sent");
    const swallow = (options as { swallowErrors?: boolean } | undefined)?.swallowErrors;
    const bytes = Buffer.from(JSON.stringify(message) + "\n", "utf8");
    const n = socket.__tryIpcWrite(bytes);
    if (typeof n !== "number") {
      if (!swallow) {
        if (cb) process.nextTick(cb, n);
        else process.nextTick(() => cp.emit("error", n));
      }
    } else if (n === bytes.length) {
      if (cb) process.nextTick(cb, null);
    } else {
      // Like Node's WriteWrap.oncomplete, report acceptance even when a later disconnect
      // cancels the write. Only immediate submission errors are reported by send().
      socket.write(n === 0 ? bytes : bytes.subarray(n), "utf8", cb ? () => cb(null) : undefined);
    }
    return socket.__writeQueueSize() < 65536 * 2;
  };
  return socket;
}

function maybeClose(cp: ChildProcess): void {
  cp.__closesGot++;
  if (cp.__closesGot === cp.__closesNeeded) cp.emit("close", cp.exitCode, cp.signalCode);
}

// Node's flushStdio: outputs nobody reads are resumed so they reach EOF and close
function flushStdio(cp: ChildProcess): void {
  for (let i = 1; i < cp.stdio.length; i++) {
    const s = cp.stdio[i] as PipeReadable | SocketDuplex | null;
    if (s === null || !s.readable) continue;
    s.resume();
  }
}

function onExit(cp: ChildProcess, code: number | null, sig: number): void {
  cp.__reaped = true;
  cp.__watch = -1;
  // Output the child wrote before exiting that is being read goes first (libuv delivers pipe data that became ready before
  // the exit notification first), bounded so a pipe that never runs dry cannot hold the exit back
  if (cp.__waits < 256 && ((cp.stdout !== null && cp.stdout.__pending() > 0) || (cp.stderr !== null && cp.stderr.__pending() > 0))) {
    cp.__waits++;
    setImmediate(() => onExit(cp, code, sig));
    return;
  }
  cp.__exited = true;
  if (sig !== 0) cp.signalCode = signalName(sig);
  else cp.exitCode = code;
  if (cp.stdin) cp.stdin.destroy();
  cp.emit("exit", cp.exitCode, cp.signalCode);
  process.nextTick(() => flushStdio(cp));
  maybeClose(cp);
}

function spawnError(errno: number, file: string, spawnargs: string[]): Error {
  const code = __tsn2_errname(errno);
  const e = new Error(`spawn ${file} ${code}`) as Error & Record<string, unknown>;
  e.errno = -errno;
  e.code = code;
  e.syscall = "spawn " + file;
  e.path = file;
  e.spawnargs = spawnargs;
  return e;
}

function startChild(n: Normalized, options: Record<string, unknown>): ChildProcess {
  checkOptions(options);
  if (options.argv0 !== undefined && options.argv0 !== null && typeof options.argv0 !== "string") throw invalidArgType("options.argv0", "string", options.argv0);
  const modes = stdioModes(options.stdio, false);
  const ipc = modes.indexOf(-1);
  if (options.serialization !== undefined && options.serialization !== "json" && options.serialization !== "advanced")
    throw invalidArgValue("options.serialization", options.serialization);
  const env = envPairs(options.env);
  if (ipc >= 0) {
    if (options.serialization === "advanced") notSupported("child_process advanced IPC serialization");
    env.push("NODE_CHANNEL_FD=" + ipc, "NODE_CHANNEL_SERIALIZATION_MODE=json");
  }
  const cp = new ChildProcess();
  cp.spawnfile = n.file;
  cp.spawnargs = [typeof options.argv0 === "string" ? options.argv0 : n.file, ...n.args];
  const r = __tsn2_spawn(n.file, cp.spawnargs, env, typeof options.cwd === "string" ? options.cwd : "", modes, options.detached === true);
  // a child that could not be started (Node: an "error" event, then "close") has its pipes too, the other ends closed
  const failed = r.length === 1 ? -r[0] : 0;
  const fds = failed === 0 ? r.slice(1) : modes.map((m, i) => (m === 0 ? __tsn2_dead_pipe(i === 0) : -1));
  const channelFd = ipc >= 0 ? fds[ipc] : -1;
  if (ipc >= 0) fds[ipc] = -1;
  if (fds[0] >= 0) cp.stdin = new PipeWritable(fds[0]);
  for (let i = 1; i <= 2; i++) {
    if (fds[i] < 0) continue;
    const rd = new PipeReadable(fds[i]);
    cp.__closesNeeded++;
    rd.on("close", () => maybeClose(cp));
    if (i === 1) cp.stdout = rd;
    else cp.stderr = rd;
  }
  cp.stdio = [cp.stdin, cp.stdout, cp.stderr];
  for (let i = 3; i < modes.length; i++) {
    const fd = fds[i];
    if (fd === undefined || fd < 0) {
      cp.stdio.push(null);
      continue;
    }
    const d = new SocketDuplex(fd);
    cp.__closesNeeded++;
    d.on("close", () => maybeClose(cp));
    cp.stdio.push(d);
  }
  const channel = ipc >= 0 ? setupChannel(cp, channelFd) : null;
  if (failed !== 0) {
    process.nextTick(() => {
      cp.__exited = true;
      cp.exitCode = -failed;
      if (cp.stdin) cp.stdin.destroy();
      cp.emit("error", spawnError(failed, n.file, n.args.slice()));
      if (channel) channel.destroy();
      process.nextTick(() => flushStdio(cp));
      maybeClose(cp);
    });
    return cp;
  }
  cp.pid = r[0];
  cp.__watch = __tsn2_child_watch(cp.pid, (code: number | null, sig: number) => onExit(cp, code, sig));
  // Node's sockets read from the start, so an output pipe keeps the process alive until it closes or its buffer is full
  if (cp.stdout) cp.stdout.read(0);
  if (cp.stderr) cp.stderr.read(0);
  for (let i = 3; i < cp.stdio.length; i++) (cp.stdio[i] as SocketDuplex | null)?.read(0);
  process.nextTick(() => cp.emit("spawn"));
  return cp;
}

// spawn(command[, args][, options])
export function spawn(command: string, args?: unknown, options?: unknown): ChildProcess {
  let a = args, o = options;
  if (a !== undefined && a !== null && !Array.isArray(a)) {
    o = a;
    a = undefined;
  }
  const opts = optionsOf(o);
  const killSignal = opts.killSignal === undefined || opts.killSignal === null ? "SIGTERM" : opts.killSignal;
  const signal = opts.signal as any;
  if (signal !== undefined && signal !== null) validateAbortSignal(signal, "options.signal");
  const child = startChild(normalizeSpawn(command, a, opts), opts);
  if (typeof opts.timeout === "number" && opts.timeout > 0) {
    let timer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      timer = null;
      try {
        child.kill(killSignal);
      } catch (err) {
        child.emit("error", err);
      }
    }, opts.timeout);
    child.once("exit", () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    });
  }
  if (signal) {
    const onAbort = (): void => {
      try {
        if (child.kill(killSignal)) child.emit("error", new AbortError(undefined, signal.reason));
      } catch (err) {
        child.emit("error", err);
      }
    };
    if (signal.aborted) process.nextTick(onAbort);
    else {
      const disposable = addAbortListener(signal, onAbort);
      child.once("exit", () => disposable[Symbol.dispose]());
    }
  }
  return child;
}

type ExecCallback = (error: Error | null, stdout: unknown, stderr: unknown) => void;

// execFile(file[, args][, options][, callback]) (lib/child_process.js): collects the output, calls back after close
export function execFile(file: string, ...rest: unknown[]): ChildProcess {
  // normalizeExecFileArgs
  let args: unknown = rest[0], options: unknown = rest[1], callback: unknown = rest[2];
  if (Array.isArray(args)) {
    args = args.slice();
  } else if (args != null && typeof args === "object") {
    callback = options;
    options = args;
    args = null;
  } else if (typeof args === "function") {
    callback = args;
    options = null;
    args = null;
  }
  if (args == null) args = [];
  if (typeof options === "function") {
    callback = options;
    options = null; // (Node spreads the function into the options: nothing)
  } else if (options != null && (typeof options !== "object" || Array.isArray(options))) throw invalidArgType("options", "object", options);
  if (options == null) options = {};
  if (callback != null && typeof callback !== "function") throw invalidArgType("callback", "function", callback);
  const opts = { encoding: "utf8", timeout: 0, maxBuffer: kMaxBuffer, killSignal: "SIGTERM", cwd: null, env: null, shell: false, ...optionsOf(options) };
  if (typeof opts.timeout !== "number" || opts.timeout < 0) throw invalidArgType("options.timeout", "number", opts.timeout);
  if (typeof opts.maxBuffer !== "number" || opts.maxBuffer < 0) throw invalidArgType("options.maxBuffer", "number", opts.maxBuffer);
  const killSig = signalNumber(opts.killSignal);
  const child = spawn(file, args as string[] | undefined, { cwd: opts.cwd, env: opts.env, shell: opts.shell, argv0: opts.argv0, detached: opts.detached, uid: opts.uid, gid: opts.gid, stdio: opts.stdio, signal: opts.signal, killSignal: opts.killSignal });
  const encoding = typeof opts.encoding === "string" && opts.encoding !== "buffer" ? opts.encoding : null;
  const _stdout: unknown[] = [];
  const _stderr: unknown[] = [];
  let stdoutLen = 0;
  let stderrLen = 0;
  let killed = false;
  let exited = false;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let ex: Error | null = null;
  let cmd = file;
  const list = Array.isArray(args) ? (args as unknown[]).map(String) : [];

  function exitHandler(code: number | null = null, signal: string | null = null): void {
    if (exited) return;
    exited = true;
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (!callback) return;
    // merge chunks
    const stdout = encoding ? _stdout.join("") : Buffer.concat(_stdout as Buffer[]);
    const stderr = encoding ? _stderr.join("") : Buffer.concat(_stderr as Buffer[]);
    if (list.length !== 0) cmd += ` ${list.join(" ")}`;
    if (!ex) {
      if (code === 0 && signal === null) {
        (callback as ExecCallback)(null, stdout, stderr);
        return;
      }
      ex = new Error(`Command failed: ${cmd}\n${stderr}`);
      const e = ex as Error & Record<string, unknown>;
      e.code = code !== null && code < 0 ? __tsn2_errname(-code) : code;
      e.killed = child.killed || killed;
      e.signal = signal;
    }
    (ex as Error & { cmd?: string }).cmd = cmd;
    (callback as ExecCallback)(ex, stdout, stderr);
  }
  function errorHandler(e: Error): void {
    ex = e;
    if (child.stdout) child.stdout.destroy();
    if (child.stderr) child.stderr.destroy();
    exitHandler();
  }
  function kill(): void {
    if (child.stdout) child.stdout.destroy();
    if (child.stderr) child.stderr.destroy();
    killed = true;
    try {
      child.kill(killSig);
    } catch (e) {
      ex = e as Error;
      exitHandler();
    }
  }
  if (opts.timeout > 0) {
    timeoutId = setTimeout(function delayedKill() {
      kill();
      timeoutId = null;
    }, opts.timeout);
  }
  function collect(stream: PipeReadable | null, which: string, chunks: unknown[], addLen: (n: number) => number): void {
    if (!stream) return;
    if (encoding) stream.setEncoding(encoding as BufferEncoding);
    stream.on("data", function onChildData(chunk: unknown) {
      // Do not need to count the length
      if (opts.maxBuffer === Infinity) {
        chunks.push(chunk);
        return;
      }
      const length = encoding ? Buffer.byteLength(chunk as string, encoding as BufferEncoding) : (chunk as Buffer).length;
      const total = addLen(length);
      if (total > opts.maxBuffer) {
        const truncatedLen = opts.maxBuffer - (total - length);
        chunks.push(encoding ? (chunk as string).slice(0, truncatedLen) : (chunk as Buffer).slice(0, truncatedLen));
        ex = codedRangeError("ERR_CHILD_PROCESS_STDIO_MAXBUFFER", `${which} maxBuffer length exceeded`);
        kill();
      } else {
        chunks.push(chunk);
      }
    });
  }
  collect(child.stdout, "stdout", _stdout, (n) => (stdoutLen += n));
  collect(child.stderr, "stderr", _stderr, (n) => (stderrLen += n));
  child.addListener("close", exitHandler);
  child.addListener("error", errorHandler);
  return child;
}

// exec(command[, options][, callback]): execFile through the shell
export function exec(command: string, options?: unknown, callback?: unknown): ChildProcess {
  if (typeof command !== "string") throw invalidArgType("command", "string", command);
  let o = options, cb = callback;
  if (typeof o === "function") {
    cb = o;
    o = undefined;
  }
  const opts = optionsOf(o);
  opts.shell = typeof opts.shell === "string" ? opts.shell : true;
  return execFile(command, opts, cb);
}

// util.promisify(exec / execFile): { stdout, stderr }, the error carrying them on failure; promise.child is the process
function customPromiseExecFunction(orig: (...a: unknown[]) => ChildProcess): (...a: unknown[]) => Promise<unknown> {
  return (...args: unknown[]) => {
    let child: ChildProcess | undefined;
    const promise = new Promise((resolve, reject) => {
      child = orig(...args, (err: Error | null, stdout: unknown, stderr: unknown) => {
        if (err !== null) {
          (err as Error & Record<string, unknown>).stdout = stdout;
          (err as Error & Record<string, unknown>).stderr = stderr;
          reject(err);
        } else {
          resolve({ stdout: stdout, stderr: stderr });
        }
      });
    });
    (promise as unknown as Record<string, unknown>).child = child;
    return promise;
  };
}
const kCustomPromisify = Symbol.for("nodejs.util.promisify.custom");
(exec as unknown as Record<symbol, unknown>)[kCustomPromisify] = customPromiseExecFunction(exec as (...a: unknown[]) => ChildProcess);
(execFile as unknown as Record<symbol, unknown>)[kCustomPromisify] = customPromiseExecFunction(execFile as (...a: unknown[]) => ChildProcess);

export function fork(..._a: unknown[]): any {
  return notSupported("child_process.fork (IPC)");
}

export default { ChildProcess: ChildProcess, spawnSync: spawnSync, execSync: execSync, execFileSync: execFileSync, spawn: spawn, exec: exec, execFile: execFile, fork: fork };
