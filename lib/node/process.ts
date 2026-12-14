// Node's `process` (the global and the "process" module) for v2: one real object, built here; the "process" module's
// default export is it, and its named exports are its members. Natives: rt/tsn2_node.h.
import { invalidArgType, codedRangeError, codedTypeError, outOfRange } from "./internal/errors.ts";
import { validateString } from "./internal/validators.ts";
import { defineGlobalAccessor } from "./internal/globals.ts";
declare function __tsn2_argv(): string[];
declare function __tsn2_environ(): string[];
declare function __tsn2_setenv(k: string, v: string): boolean;
declare function __tsn2_unsetenv(k: string): boolean;
declare function __tsn2_cwd(): string | undefined;
declare function __tsn2_pid(): number;
declare function __tsn2_ppid(): number;
declare function __tsn2_id(which: number): number;
declare function __tsn2_uname(): string[];
declare function __tsn2_exit(code: number): never;
declare function __tsn2_std_write(fd: number, s: string): boolean;
declare function __tsn2_write_bytes(fd: number, v: unknown): number;
declare function __tsn2_kind(v: unknown): number;
declare function __tsn2_hrtime(): number[];
declare function __tsn2_memory_usage(): number[];
declare function __tsn2_rusage(): number[];
declare function __tsn2_constrained_memory(): number;
declare function __tsn2_available_memory(): number;
declare function __tsn2_umask(mask: number | undefined): number;
declare function __tsn2_since_start_ms(): number;
declare function __tsn2_isatty(fd: number): boolean;
declare function __tsn2_next_tick0(callback: unknown): void;
declare function __tsn2_next_tick1(callback: unknown, a0: unknown): void;
declare function __tsn2_next_tick2(callback: unknown, a0: unknown, a1: unknown): void;
declare function __tsn2_next_tick3(callback: unknown, a0: unknown, a1: unknown, a2: unknown): void;
declare function __tsn2_next_tick(callback: unknown, args: unknown[]): void;

export const argv: string[] = __tsn2_argv();
export const argv0: string = argv[0];
export const execPath: string = argv[0];
export const execArgv: string[] = [];

// process.env is not a plain object (Node: lib/internal/process/per_thread.js, an EnvVar proxy over the C environment): a
// write or a delete has to reach the C environment, so that getenv, the console's color decision and the environment of a
// child process see it. Reads, `in`, Object.keys, spread and for-in are the target object's, as before.
const envStore: Record<string, string> = {};
{
  const kv = __tsn2_environ();
  for (let i = 0; i + 1 < kv.length; i += 2) envStore[kv[i]] = kv[i + 1];
}
// Node's rules for a value, and for a name: String(value) (a Symbol throws TypeError, as String(Symbol()) would not), and a
// name setenv refuses ("" or one with "=") is not kept — a read of it is undefined, as in Node.
function envString(v: unknown): string {
  if (typeof v === "symbol") throw new TypeError("Cannot convert a Symbol value to a string");
  return String(v);
}
export const env: Record<string, string | undefined> = new Proxy(envStore, {
  set(target, p, value) {
    const k = envString(p);
    const s = envString(value);
    if (!__tsn2_setenv(k, s)) return true;
    target[k] = s;
    return true;
  },
  deleteProperty(target, p) {
    if (typeof p === "symbol") return true;   // nothing to delete: a name is a string (Node ignores it too)
    delete target[p];
    __tsn2_unsetenv(p);
    return true;
  },
});

export const version = "v24.21.0";
export const platform = __tsn2_uname()[0] === "Darwin" ? "darwin" : "linux";
// process.versions of Node v24.21.0 (the version a compiled program behaves as), copied from that release in its key order
// (the same table as v1's lib/node/process.ts)
export const versions: Record<string, string> = {
  node: "24.21.0", acorn: "8.18.0", ada: "4.0.0", amaro: "1.1.11", ares: "1.34.8", brotli: "1.2.0", cldr: "48.0", icu: "78.3", llhttp: "9.4.3", merve: "1.2.2", modules: "137", napi: "10", nbytes: "0.1.4", ncrypto: "0.0.1", nghttp2: "1.70.0", nghttp3: "", ngtcp2: "", openssl: "3.5.8", simdjson: "4.6.7", simdutf: "6.4.0", sqlite: "3.53.4", tz: "2026c", undici: "7.29.1", unicode: "17.0", uv: "1.52.1", uvwasi: "0.0.23", v8: "13.6.233.17-node.53", zlib: "1.3.2.1-motley-8002e91", zstd: "1.5.7",
};
export const release = { name: "node" };
// the features Node 24 reports on Linux (tsn has no inspector, but `typeof process.features.x` checks should see Node's shape)
export const features = {
  inspector: true, debug: false, uv: true, ipv6: true, tls_alpn: true, tls_sni: true, tls_ocsp: true, tls: true,
  cached_builtins: true, require_module: true, typescript: "strip",
};
declare function __tsn2_unsupported(what: string): never;
function notYet(what: string): never {
  return __tsn2_unsupported("process." + what);
}
// ---- process as an event emitter: "exit", "beforeExit" and the signals are delivered (rt/tsn2_fdio.h); events tsn cannot
// raise yet (uncaughtException, unhandledRejection, warning, message, ...) are refused rather than silently never emitted ----
declare function __tsn2_signal_set(signo: number, on: boolean, fn: unknown): number;
declare function __tsn2_set_exit_hook(fn: unknown): void;
declare function __tsn2_kill(pid: number, sig: number): number;
declare function __tsn2_errname(no: number): string;
type Listener = (...args: any[]) => any;
const signals: Record<string, number> = platform === "darwin" ? {
  SIGHUP: 1, SIGINT: 2, SIGQUIT: 3, SIGILL: 4, SIGTRAP: 5, SIGABRT: 6, SIGIOT: 6, SIGEMT: 7, SIGFPE: 8, SIGKILL: 9,
  SIGBUS: 10, SIGSEGV: 11, SIGSYS: 12, SIGPIPE: 13, SIGALRM: 14, SIGTERM: 15, SIGURG: 16, SIGSTOP: 17, SIGTSTP: 18, SIGCONT: 19,
  SIGCHLD: 20, SIGTTIN: 21, SIGTTOU: 22, SIGIO: 23, SIGXCPU: 24, SIGXFSZ: 25, SIGVTALRM: 26, SIGPROF: 27, SIGWINCH: 28,
  SIGINFO: 29, SIGUSR1: 30, SIGUSR2: 31,
} : {
  SIGHUP: 1, SIGINT: 2, SIGQUIT: 3, SIGILL: 4, SIGTRAP: 5, SIGABRT: 6, SIGIOT: 6, SIGBUS: 7, SIGFPE: 8, SIGKILL: 9, SIGUSR1: 10,
  SIGSEGV: 11, SIGUSR2: 12, SIGPIPE: 13, SIGALRM: 14, SIGTERM: 15, SIGCHLD: 17, SIGSTKFLT: 16, SIGCONT: 18, SIGSTOP: 19, SIGTSTP: 20,
  SIGTTIN: 21, SIGTTOU: 22, SIGURG: 23, SIGXCPU: 24, SIGXFSZ: 25, SIGVTALRM: 26, SIGPROF: 27, SIGWINCH: 28, SIGIO: 29, SIGPOLL: 29,
  SIGPWR: 30, SIGSYS: 31,
};
const events = new Map<string, Listener[]>();
let maxListeners = 10;
function isSignal(ev: string): boolean {
  return ev.length > 3 && ev.startsWith("SIG") && signals[ev] !== undefined;
}
function checkEvent(ev: unknown, what: string): string {
  if (typeof ev === "string" && (ev === "exit" || ev === "beforeExit" || ev === "warning" || isSignal(ev))) return ev;
  if (typeof ev === "string" && (ev === "uncaughtException" || ev === "unhandledRejection" || ev === "uncaughtExceptionMonitor")) return ev;
  return notYet(`${what}(${typeof ev === "string" ? JSON.stringify(ev) : String(ev)})`);
}
// 'uncaughtException' (err, origin), 'uncaughtExceptionMonitor' (err, origin) and 'unhandledRejection' (reason, promise):
// the runtime asks onUncaught (rt/tsn2_fdio.h __tsn2_set_uncaught_hook) before its own report; true = handled
// (lib/internal/process/execution.js createOnGlobalUncaughtException, lib/internal/process/promises.js "throw" mode)
declare function __tsn2_set_uncaught_hook(fn: unknown): void;
declare function __tsn2_inspect_opts(v: unknown, depth: number, showHidden: boolean, breakLength: number, compact: number, colors: boolean): string;
// origin 2: the program dies of it (value = the exit code): 'exit' first, as Node's _fatalException does
function onUncaught(origin: number, value: unknown, promise: unknown): boolean {
  if (origin === 2) {
    if (!exiting) {
      exiting = true;
      process.exitCode = value as number;
      emit("exit", value);
    }
    return false;
  }
  let err = value;
  let kind = "uncaughtException";
  if (origin === 1) {
    if (emit("unhandledRejection", value, promise)) return true;
    kind = "unhandledRejection";
    if (!(value instanceof Error)) {
      const e = new Error("This error originated either by throwing inside of an async function without a catch block, " +
        "or by rejecting a promise which was not handled with .catch(). The promise rejected with the reason \"" +
        (typeof value === "string" ? value : __tsn2_inspect_opts(value, 2, false, 128, 3, false)) + "\".") as Error & { code?: string };
      e.name = "UnhandledPromiseRejection";
      e.code = "ERR_UNHANDLED_REJECTION";
      err = e;
    }
  }
  emit("uncaughtExceptionMonitor", err, kind);
  return emit("uncaughtException", err, kind);
}
function checkListener(listener: unknown): void {
  if (typeof listener !== "function") throw invalidArgType("listener", "function", listener);
}
function onSignal(signo: number): void {
  for (const ev of Array.from(events.keys())) if (isSignal(ev) && signals[ev] === signo) emit(ev, ev);
}
function signalUsed(ev: string, on: boolean): void {
  const r = __tsn2_signal_set(signals[ev], on, onSignal);
  if (r < 0) {
    const code = __tsn2_errname(-r);
    const e = new Error(`uv_signal_start ${code}`) as Error & { errno?: number; code?: string; syscall?: string };
    e.errno = r; e.code = code; e.syscall = "uv_signal_start";
    throw e;
  }
}
function addListener(ev: unknown, listener: unknown, prepend: boolean, what: string): typeof process {
  checkListener(listener);
  const name = checkEvent(ev, what);
  let list = events.get(name);
  if (list === undefined) {
    if (isSignal(name)) signalUsed(name, true);
    list = [];
    events.set(name, list);
  }
  if (prepend) list.unshift(listener as Listener); else list.push(listener as Listener);
  return process;
}
function onceWrap(ev: unknown, listener: unknown): Listener {
  checkListener(listener);
  const state = { fired: false };
  const wrapped: any = function (...args: any[]): any {
    if (state.fired) return undefined;
    state.fired = true;
    removeListener(ev as string, wrapped);
    return (listener as Listener)(...args);
  };
  wrapped.listener = listener;
  return wrapped;
}
function dropEvent(name: string): void {
  events.delete(name);
  if (isSignal(name)) signalUsed(name, false);
}
export function on(ev: string, listener: Listener): typeof process { return addListener(ev, listener, false, "on"); }
export function once(ev: string, listener: Listener): typeof process { checkEvent(ev, "once"); return addListener(ev, onceWrap(ev, listener), false, "once"); }
export function prependListener(ev: string, listener: Listener): typeof process { return addListener(ev, listener, true, "prependListener"); }
export function prependOnceListener(ev: string, listener: Listener): typeof process {
  checkEvent(ev, "prependOnceListener");
  return addListener(ev, onceWrap(ev, listener), true, "prependOnceListener");
}
export function removeListener(ev: string, listener: Listener): typeof process {
  checkListener(listener);
  const list = events.get(ev);
  if (list === undefined) return process;
  for (let i = list.length - 1; i >= 0; i--) {
    const l: any = list[i];
    if (l === listener || l.listener === listener) {
      list.splice(i, 1);
      if (list.length === 0) dropEvent(ev);
      break;
    }
  }
  return process;
}
export function removeAllListeners(ev?: string): typeof process {
  if (ev === undefined) { for (const name of Array.from(events.keys())) dropEvent(name); }
  else if (events.has(ev)) dropEvent(ev);
  return process;
}
export function emit(ev: string, ...args: any[]): boolean {
  const list = events.get(ev);
  if (list === undefined) return false;
  for (const l of list.slice()) l(...args);
  return true;
}
export function listenerCount(ev: string, listener?: Listener): number {
  const list = events.get(ev);
  if (list === undefined) return 0;
  if (listener === undefined) return list.length;
  let n = 0;
  for (const l of list) if (l === listener || (l as any).listener === listener) n++;
  return n;
}
export function listeners(ev: string): Listener[] {
  const list = events.get(ev);
  return list === undefined ? [] : list.map((l: any) => l.listener || l);
}
export function rawListeners(ev: string): Listener[] {
  const list = events.get(ev);
  return list === undefined ? [] : list.slice();
}
// Node's own process has internal newListener / removeListener listeners (signal setup), listed first
export function eventNames(): string[] { return ["newListener", "removeListener"].concat(Array.from(events.keys())); }
export function setMaxListeners(n: number): typeof process { maxListeners = n; return process; }
export function getMaxListeners(): number { return maxListeners; }

// kill(pid[, signal]): signal names or numbers; a failure throws Node's errnoException ("kill ESRCH")
export function kill(pid: number, sig?: string | number): true {
  if (typeof pid !== "number" || pid !== (pid | 0)) throw invalidArgType("pid", "number", pid);
  let signo = 15;
  if (typeof sig === "number") signo = sig;
  else if (typeof sig === "string") {
    if (!sig.startsWith("SIG") || signals[sig] === undefined) {
      const e = new TypeError(`Unknown signal: ${sig}`) as TypeError & { code?: string };
      e.code = "ERR_UNKNOWN_SIGNAL";
      throw e;
    }
    signo = signals[sig];
  } else if (sig !== undefined) throw invalidArgType("signal", "string or number", sig);
  const r = __tsn2_kill(pid, signo);
  if (r < 0) {
    const code = __tsn2_errname(-r);
    const e = new Error(`kill ${code}`) as Error & { errno?: number; code?: string; syscall?: string };
    e.errno = r; e.code = code; e.syscall = "kill";
    throw e;
  }
  return true;
}

// the end of the program (rt/tsn2.h tsn2_exit): "beforeExit" while listeners give the loop more work, then "exit"; the
// result is the exit code (process.exitCode, which listeners may change)
let exiting = false;
function exitCodeNow(dflt: number = 0): number {
  const c = process.exitCode;
  return c === undefined || c === null ? dflt : Number(c) | 0;
}
function exitHook(kind: number, code: number): number {
  if (kind === 0) {
    if (!exiting) emit("beforeExit", exitCodeNow(code));
    return 0;
  }
  if (!exiting) {
    exiting = true;
    emit("exit", exitCodeNow(code));
  }
  return exitCodeNow(code);
}
__tsn2_set_exit_hook(exitHook);
__tsn2_set_uncaught_hook(onUncaught);

// getBuiltinModule(id): the exports object of a built-in module (calls with a literal name are resolved at compile time,
// src/hir_creq.rs; this is the run-time path). __tsn2_builtin_module (a compiler intrinsic, hir_creq.rs) knows the
// built-in modules compiled into the program: null for a built-in this program does not contain (refused), undefined for
// a name that is no built-in module (Node: undefined).
declare function __tsn2_builtin_module(id: string): unknown;
export function getBuiltinModule(id: string): unknown {
  if (typeof id !== "string") throw invalidArgType("id", "string", id);
  const m = __tsn2_builtin_module(id);
  if (m === null) return notYet(`getBuiltinModule("${id}") of a built-in module not compiled into the program`);
  return m;
}
export const pid: number = __tsn2_pid();
export const ppid: number = __tsn2_ppid();

function machine(): string {
  const m = __tsn2_uname()[3];
  if (m === "x86_64") return "x64";
  if (m === "aarch64") return "arm64";
  if (m === "i686" || m === "i386") return "ia32";
  if (m === "armv7l" || m === "armv6l") return "arm";
  return m;
}
export const arch: string = machine();

export function cwd(): string {
  const d = __tsn2_cwd();
  return d === undefined ? "" : d;
}
// process.report (lib/internal/process/report.js): Node's settings with their defaults; producing a diagnostic report
// (getReport / writeReport) is not supported yet
export const report = {
  compact: false,
  directory: "",
  filename: "",
  excludeNetwork: false,
  excludeEnv: false,
  reportOnFatalError: false,
  reportOnSignal: false,
  reportOnUncaughtException: false,
  signal: "SIGUSR2",
  getReport(err?: unknown): object {
    return notYet("report.getReport");
  },
  writeReport(file?: unknown, err?: unknown): string {
    return notYet("report.writeReport");
  },
};
declare function __tsn2_chdir(dir: string): void;
// process.chdir(directory) (lib/internal/bootstrap/switches/does_own_process_state.js wrappedChdir)
export function chdir(directory: string): void {
  validateString(directory, "directory");
  __tsn2_chdir(directory);
}
export function uptime(): number {
  return __tsn2_since_start_ms() / 1000;
}
export function hrtime(prev?: number[]): number[] {
  const t = __tsn2_hrtime();
  if (prev === undefined) return t;
  let s = t[0] - prev[0];
  let ns = t[1] - prev[1];
  if (ns < 0) {
    s = s - 1;
    ns = ns + 1e9;
  }
  return [s, ns];
}
// hrtime.bigint(): the monotonic clock in nanoseconds
(hrtime as any).bigint = function bigint(): bigint {
  const t = __tsn2_hrtime();
  return BigInt(t[0]) * 1000000000n + BigInt(t[1]);
};
// The memory of a tsn program: its collector's heap, in the fields of V8's (nothing is counted as external or as ArrayBuffers)
export function memoryUsage(): { rss: number; heapTotal: number; heapUsed: number; external: number; arrayBuffers: number } {
  const m = __tsn2_memory_usage();
  return { rss: m[0], heapTotal: m[1], heapUsed: m[2], external: 0, arrayBuffers: 0 };
}
(memoryUsage as any).rss = function rss(): number {
  return __tsn2_memory_usage()[0];
};
// process.cpuUsage([previousValue]) (lib/internal/process/per_thread.js)
export function cpuUsage(prevValue?: { user: number; system: number }): { user: number; system: number } {
  if (prevValue) {
    for (const k of ["user", "system"] as const) {
      const v: unknown = k === "user" ? prevValue.user : prevValue.system; // (named reads: a computed key on an unknown object is an unknown read for the solver)
      if (typeof v === "number" && v <= Number.MAX_SAFE_INTEGER && v >= 0) continue;
      if (k === "user" && (typeof prevValue !== "object" || Array.isArray(prevValue))) throw invalidArgType("prevValue", "object", prevValue);
      if (typeof v !== "number") throw invalidArgType("prevValue." + k, "number", v);
      throw codedRangeError("ERR_INVALID_ARG_VALUE", `The property 'prevValue.${k}' is invalid. Received ${v}`);
    }
  }
  const u = __tsn2_rusage();
  if (prevValue) return { user: u[0] - prevValue.user, system: u[1] - prevValue.system };
  return { user: u[0], system: u[1] };
}
export function resourceUsage(): Record<string, number> {
  const u = __tsn2_rusage();
  return {
    userCPUTime: u[0], systemCPUTime: u[1], maxRSS: u[2], sharedMemorySize: u[3], unsharedDataSize: u[4], unsharedStackSize: u[5],
    minorPageFault: u[6], majorPageFault: u[7], swappedOut: u[8], fsRead: u[9], fsWrite: u[10], ipcSent: u[11], ipcReceived: u[12],
    signalsCount: u[13], voluntaryContextSwitches: u[14], involuntaryContextSwitches: u[15],
  };
}
export function constrainedMemory(): number {
  return __tsn2_constrained_memory();
}
export function availableMemory(): number {
  return __tsn2_available_memory();
}
// process.umask([mask]): an octal string or a 32-bit unsigned integer (parseFileMode)
export function umask(mask?: number | string): number {
  if (mask === undefined) return __tsn2_umask(undefined);
  let m: unknown = mask;
  if (typeof m === "string") {
    if (!/^[0-7]+$/.test(m)) throw codedTypeError("ERR_INVALID_ARG_VALUE", `The argument 'mask' must be a 32-bit unsigned integer or an octal string. Received '${m}'`);
    m = parseInt(m, 8);
  }
  if (typeof m !== "number") throw invalidArgType("mask", "number", m);
  if (!Number.isInteger(m)) throw outOfRange("mask", "an integer", m);
  if (m < 0 || m > 4294967295) throw outOfRange("mask", ">= 0 && <= 4294967295", m);
  return __tsn2_umask(m);
}
export function getuid(): number {
  return __tsn2_id(0);
}
export function geteuid(): number {
  return __tsn2_id(1);
}
export function getgid(): number {
  return __tsn2_id(2);
}
export function getegid(): number {
  return __tsn2_id(3);
}
export function exit(code?: number): never {
  if (code !== undefined) process.exitCode = code;
  if (!exiting) {
    exiting = true;
    emit("exit", exitCodeNow());
  }
  return __tsn2_exit(exitCodeNow());
}

// write(chunk[, encoding][, callback]) on fd 1 / 2: strings (UTF-8) and byte views, synchronously (Node's stdout to a file or
// pipe is synchronous too); the callback runs on the next tick. Not a stream here yet: other encodings, pipe / events /
// stream state say not supported yet (or are absent).
function stdWrite(fd: number, chunk: unknown, encoding?: unknown, cb?: unknown): boolean {
  if (typeof encoding === "function") {
    cb = encoding;
    encoding = undefined;
  }
  if (typeof chunk === "string") {
    if (encoding !== undefined && encoding !== null && encoding !== "utf8" && encoding !== "utf-8" && encoding !== "buffer")
      __tsn2_unsupported(`process.${fd === 1 ? "stdout" : "stderr"}.write with the encoding ${String(encoding)}`);
    __tsn2_std_write(fd, chunk);
  } else if (__tsn2_kind(chunk) === 21) {
    // a byte view (TSN2_K_BYTES; not ArrayBuffer.isView: that global would load node:buffer into every program)
    __tsn2_write_bytes(fd, chunk);
  } else {
    throw invalidArgType("chunk", "string or an instance of Buffer, TypedArray, or DataView", chunk);
  }
  if (typeof cb === "function") nextTick(cb as () => void);
  return true;
}
const plainStdout = {
  fd: 1,
  isTTY: __tsn2_isatty(1) ? true : undefined,  // Node: only a tty.WriteStream has it
  write(chunk: unknown, encoding?: unknown, cb?: unknown): boolean {
    return stdWrite(1, chunk, encoding, cb);
  },
};
const plainStderr = {
  fd: 2,
  isTTY: __tsn2_isatty(2) ? true : undefined,
  write(chunk: unknown, encoding?: unknown, cb?: unknown): boolean {
    return stdWrite(2, chunk, encoding, cb);
  },
};
// process.stdout / stderr / stdin: the streams of internal/stdio.ts when the program uses them as streams (src/nodelib.rs
// ON_DEMAND loads that module, which registers its factory here), made on first access as in Node (getters); else the
// plain write objects above (stdin then says not supported: a program reaching it without the name stdin). The named
// exports follow once a stream is made (an `import { stdout }` read before any access sees the plain object).
export let stdout: any = plainStdout;
export let stderr: any = plainStderr;
export let stdin: any = undefined;
let stdioFactory: ((fd: number) => unknown) | undefined;
const stdioMade = [false, false, false];
export function __setStdio(make: (fd: number) => unknown): void {
  stdioFactory = make;
}
export function getStdio(fd: number): any {
  if (stdioFactory === undefined) {
    if (fd === 0) return notYet("stdin reached without the name stdin in the program");
    return fd === 1 ? plainStdout : plainStderr;
  }
  if (!stdioMade[fd]) {
    stdioMade[fd] = true;
    const s = stdioFactory(fd);
    if (fd === 0) stdin = s;
    else if (fd === 1) stdout = s;
    else stderr = s;
  }
  return fd === 0 ? stdin : fd === 1 ? stdout : stderr;
}

// ---- process.emitWarning (lib/internal/process/warning.js): a warning object, then on the next tick the "warning" event
// and the default listener's stderr line "(node:pid) [code] Name: message" ----
declare function __tsn2_emit_warning_text(text: string): void;
export function emitWarning(warning: unknown, type?: unknown, code?: unknown, ctor?: unknown): void {
  let detail: string | undefined;
  if (type !== null && typeof type === "object" && !Array.isArray(type)) {
    const o = type as { type?: unknown; code?: unknown; detail?: unknown };
    code = o.code;
    if (typeof o.detail === "string") detail = o.detail;
    type = o.type || "Warning";
  } else if (typeof type === "function") {
    code = undefined;
    type = "Warning";
  }
  if (type !== undefined && typeof type !== "string") throw invalidArgType("type", "string", type);
  if (typeof code === "function") code = undefined;
  else if (code !== undefined && typeof code !== "string") throw invalidArgType("code", "string", code);
  let w: Error & { code?: string; detail?: string };
  if (typeof warning === "string") {
    w = new Error(warning);
    w.name = String(type || "Warning");
    if (code !== undefined) w.code = code as string;
    if (detail !== undefined) w.detail = detail;
  } else if (warning instanceof Error) {
    w = warning;
  } else {
    throw invalidArgType("warning", "string or an instance of Error", warning);
  }
  nextTick(() => {
    // Node's own listener (added at startup, so first) prints; then the program's
    let text = (w.code !== undefined ? "[" + w.code + "] " : "") + w.name + ": " + w.message;
    if (typeof w.detail === "string") text += "\n" + w.detail;
    __tsn2_emit_warning_text(text);
    emit("warning", w);
  });
}

// the nextTick queue of the event loop (rt/tsn2_async.h)
export function nextTick(callback: (...args: any[]) => void, ...args: any[]): void {
  const n = args.length;
  if (n === 0) __tsn2_next_tick0(callback);
  else if (n === 1) __tsn2_next_tick1(callback, args[0]);
  else if (n === 2) __tsn2_next_tick2(callback, args[0], args[1]);
  else if (n === 3) __tsn2_next_tick3(callback, args[0], args[1], args[2]);
  else __tsn2_next_tick(callback, args.slice());
}

// Node 24, lib/internal/process/per_thread.js. Symbol hooks have priority
// even when a truthy non-function shadows the legacy method.
export function ref(value: any): void {
  if (value == null) return;
  const fn = value[Symbol.for("nodejs.ref")] || value.ref;
  if (typeof fn === "function") Reflect.apply(fn, value, []);
}

export function unref(value: any): void {
  if (value == null) return;
  const fn = value[Symbol.for("nodejs.unref")] || value.unref;
  if (typeof fn === "function") Reflect.apply(fn, value, []);
}

const process = {
  ref: ref,
  unref: unref,
  argv: argv,
  argv0: argv0,
  execPath: execPath,
  execArgv: execArgv,
  env: env,
  version: version,
  versions: versions,
  release: release,
  features: features,
  platform: platform,
  arch: arch,
  pid: pid,
  ppid: ppid,
  exitCode: undefined as number | undefined,
  cwd: cwd,
  uptime: uptime,
  hrtime: hrtime,
  memoryUsage: memoryUsage,
  cpuUsage: cpuUsage,
  resourceUsage: resourceUsage,
  constrainedMemory: constrainedMemory,
  availableMemory: availableMemory,
  umask: umask,
  getuid: getuid,
  geteuid: geteuid,
  getgid: getgid,
  getegid: getegid,
  exit: exit,
  nextTick: nextTick,
  get stdin(): any {
    return getStdio(0);
  },
  get stdout(): any {
    return getStdio(1);
  },
  get stderr(): any {
    return getStdio(2);
  },
  // process.title reads back what was assigned; before any assignment Node answers its argv[0] — "node" for the
  // `node main.ts` a compiled program behaves as (v1's lib/node/process.ts answers "node" for the same reason)
  title: "node",
  kill: kill,
  emit: emit,
  on: on,
  addListener: on,
  once: once,
  prependListener: prependListener,
  prependOnceListener: prependOnceListener,
  removeListener: removeListener,
  off: removeListener,
  removeAllListeners: removeAllListeners,
  listenerCount: listenerCount,
  listeners: listeners,
  rawListeners: rawListeners,
  eventNames: eventNames,
  setMaxListeners: setMaxListeners,
  getMaxListeners: getMaxListeners,
  getBuiltinModule: getBuiltinModule,
  chdir: chdir,
  report: report,
  emitWarning: emitWarning,
};
export default process;
// the global object's `process` (nodelib::GLOBALS)
Object.defineProperty(process, Symbol.toStringTag, { value: "process", writable: false, enumerable: false, configurable: true });
defineGlobalAccessor("process", process);
