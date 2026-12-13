// Node's os module for v2 (ported from v1's lib/node/os.ts, which was checked against Node and libuv on Linux).
// Natives: rt/tsn2_node.h.
import { env, arch as processArch, platform as processPlatform } from "./process.ts";
import { outOfRange, invalidArgType } from "./internal/errors.ts";

declare function __tsn2_hostname(): string;
declare function __tsn2_pw_home(): string;
declare function __tsn2_uname(): string[];
declare function __tsn2_ncpu(): number;
declare function __tsn2_id(which: number): number;
declare function __tsn2_read_text(path: string): string | undefined;
declare function __tsn2_getpriority(pid: number): number;
declare function __tsn2_setpriority(pid: number, priority: number): number;
declare function __tsn2_errname(no: number): string;
declare function __tsn2_errmsg(no: number): string;
declare function __tsn2_clk_tck(): number;

export const EOL = "\n";
export const devNull = "/dev/null";

export function homedir(): string {
  const home = env.HOME;
  if (home !== undefined) return home;
  return __tsn2_pw_home();
}

export function tmpdir(): string {
  let dir = env.TMPDIR ?? "";
  if (dir.length === 0) dir = env.TMP ?? "";
  if (dir.length === 0) dir = env.TEMP ?? "";
  if (dir.length === 0) dir = "/tmp";
  if (dir.length > 1 && dir.endsWith("/")) dir = dir.slice(0, -1);
  return dir;
}

export function platform(): string {
  return processPlatform;
}
export function type(): string {
  return __tsn2_uname()[0];
}
export function release(): string {
  return __tsn2_uname()[2];
}
export function version(): string {
  return __tsn2_uname()[4];
}
export function machine(): string {
  return __tsn2_uname()[3];
}
export function arch(): string {
  return processArch;
}
export function hostname(): string {
  return __tsn2_hostname();
}
export function endianness(): string {
  return "LE";
}
export function availableParallelism(): number {
  return __tsn2_ncpu();
}

function trimSpace(s: string): string {
  let start = 0;
  let end = s.length;
  while (start < end && (s.charCodeAt(start) === 32 || s.charCodeAt(start) === 9)) start++;
  while (end > start && (s.charCodeAt(end - 1) === 32 || s.charCodeAt(end - 1) === 9 || s.charCodeAt(end - 1) === 13 || s.charCodeAt(end - 1) === 10)) end--;
  return s.slice(start, end);
}

function cpuModel(): string {
  const text = __tsn2_read_text("/proc/cpuinfo");
  if (text === undefined) return "";
  for (const line of text.split("\n")) {
    if (!line.startsWith("model name")) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    return trimSpace(line.slice(colon + 1));
  }
  return "";
}

function cpuSpeed(index: number): number {
  const text = __tsn2_read_text("/sys/devices/system/cpu/cpu" + String(index) + "/cpufreq/scaling_cur_freq");
  if (text === undefined) return 0;
  return Math.floor(Number(trimSpace(text)) / 1000);
}

// libuv: ticks × (1000 / CLK_TCK) milliseconds; only the irq column counts for irq
function cpuTimes(line: string): { user: number; nice: number; sys: number; idle: number; irq: number } {
  const fields = line.split(" ");
  const ticks: number[] = [];
  for (let i = 1; i < fields.length; i++) {
    if (fields[i].length > 0) ticks.push(Number(fields[i]));
  }
  const mult = 1000 / __tsn2_clk_tck();
  const at = (i: number): number => (ticks.length > i ? ticks[i] : 0) * mult;
  return { user: at(0), nice: at(1), sys: at(2), idle: at(3), irq: at(5) };
}

export function cpus(): { model: string; speed: number; times: { user: number; nice: number; sys: number; idle: number; irq: number } }[] {
  const out: { model: string; speed: number; times: { user: number; nice: number; sys: number; idle: number; irq: number } }[] = [];
  const model = cpuModel();
  const text = __tsn2_read_text("/proc/stat");
  if (text === undefined) return out;
  let index = 0;
  for (const line of text.split("\n")) {
    if (!line.startsWith("cpu")) continue;
    const c = line.charCodeAt(3);
    if (!(c >= 48 && c <= 57)) continue;
    out.push({ model, speed: cpuSpeed(index), times: cpuTimes(line) });
    index = index + 1;
  }
  return out;
}

export function userInfo(): { uid: number; gid: number; username: string; homedir: string; shell: string | null } {
  const uid = __tsn2_id(0);
  const gid = __tsn2_id(2);
  const text = __tsn2_read_text("/etc/passwd") ?? "";
  for (const line of text.split("\n")) {
    if (line.length === 0) continue;
    const fields = line.split(":");
    if (fields.length < 7) continue;
    if (Number(fields[2]) !== uid) continue;
    const shell = fields[6];
    return { uid, gid, username: fields[0], homedir: fields[5], shell: shell.length === 0 ? null : shell };
  }
  throw systemError("uv_os_get_passwd", 2);
}

function meminfoBytes(field: string): number {
  const text = __tsn2_read_text("/proc/meminfo");
  if (text === undefined) return 0;
  for (const line of text.split("\n")) {
    if (!line.startsWith(field + ":")) continue;
    const parts = line.split(" ");
    for (let i = 1; i < parts.length; i++) if (parts[i].length > 0) return Number(parts[i]) * 1024;
    return 0;
  }
  return 0;
}
export function totalmem(): number {
  return meminfoBytes("MemTotal");
}
export function freemem(): number {
  return meminfoBytes("MemAvailable");
}
export function uptime(): number {
  const text = __tsn2_read_text("/proc/uptime");
  if (text === undefined) return 0;
  return Number(text.split(" ")[0]);
}
export function loadavg(): number[] {
  const text = __tsn2_read_text("/proc/loadavg");
  const values: number[] = [];
  if (text !== undefined) {
    for (const part of text.split(" ")) {
      if (values.length === 3) break;
      if (part.length > 0) values.push(Number(part));
    }
  }
  while (values.length < 3) values.push(0);
  return values;
}

// Node's SystemError (lib/internal/errors.js): `SystemError [ERR_SYSTEM_ERROR]: A system error occurred: <syscall>
// returned <CODE> (<message>)`, with code / info / errno / syscall
declare function __tsn2_err_code_header(e: Error, code: string): void;
function systemError(syscall: string, no: number): Error {
  const code = __tsn2_errname(no);
  const message = __tsn2_errmsg(no);
  const e = new Error(`A system error occurred: ${syscall} returned ${code} (${message})`);
  const x = e as unknown as Record<string, unknown>;
  x.name = "SystemError";
  x.code = "ERR_SYSTEM_ERROR";
  x.info = { errno: -no, code, message, syscall };
  x.errno = -no;
  x.syscall = syscall;
  __tsn2_err_code_header(e, "ERR_SYSTEM_ERROR");
  return e;
}

function checkInt(v: unknown, name: string, lo: number, hi: number): void {
  if (typeof v !== "number") throw invalidArgType(name, "number", v);
  if (!Number.isInteger(v)) throw outOfRange(name, "an integer", v);
  if (v < lo || v > hi) throw outOfRange(name, `>= ${lo} && <= ${hi}`, v);
}

export function getPriority(pid?: number): number {
  if (pid === undefined) pid = 0;
  checkInt(pid, "pid", -2147483648, 2147483647);
  const r = __tsn2_getpriority(pid);
  if (r < -100) throw systemError("uv_os_getpriority", -(r + 100));
  return r;
}

export function setPriority(pid: number, priority?: number): void {
  if (priority === undefined) {
    priority = pid;
    pid = 0;
  }
  checkInt(pid, "pid", -2147483648, 2147483647);
  checkInt(priority, "priority", -20, 19);
  const r = __tsn2_setpriority(pid, priority);
  if (r !== 0) throw systemError("uv_os_setpriority", -r);
}

export function networkInterfaces(): Record<string, unknown[]> {
  throw new Error("v2: os.networkInterfaces not supported yet");
}

const isDarwin = processPlatform === "darwin";
export const constants = {
  UV_UDP_REUSEADDR: 4,
  dlopen: isDarwin
    ? { RTLD_LAZY: 1, RTLD_NOW: 2, RTLD_GLOBAL: 8, RTLD_LOCAL: 4 }
    : { RTLD_LAZY: 1, RTLD_NOW: 2, RTLD_GLOBAL: 256, RTLD_LOCAL: 0, RTLD_DEEPBIND: 8 },
  errno: isDarwin ? {
    E2BIG: 7, EACCES: 13, EADDRINUSE: 48, EADDRNOTAVAIL: 49, EAFNOSUPPORT: 47, EAGAIN: 35, EALREADY: 37, EBADF: 9, EBADMSG: 94, EBUSY: 16,
    ECANCELED: 89, ECHILD: 10, ECONNABORTED: 53, ECONNREFUSED: 61, ECONNRESET: 54, EDEADLK: 11, EDESTADDRREQ: 39, EDOM: 33, EDQUOT: 69,
    EEXIST: 17, EFAULT: 14, EFBIG: 27, EHOSTUNREACH: 65, EIDRM: 90, EILSEQ: 92, EINPROGRESS: 36, EINTR: 4, EINVAL: 22, EIO: 5, EISCONN: 56,
    EISDIR: 21, ELOOP: 62, EMFILE: 24, EMLINK: 31, EMSGSIZE: 40, EMULTIHOP: 95, ENAMETOOLONG: 63, ENETDOWN: 50, ENETRESET: 52,
    ENETUNREACH: 51, ENFILE: 23, ENOBUFS: 55, ENODATA: 96, ENODEV: 19, ENOENT: 2, ENOEXEC: 8, ENOLCK: 77, ENOLINK: 97, ENOMEM: 12,
    ENOMSG: 91, ENOPROTOOPT: 42, ENOSPC: 28, ENOSR: 98, ENOSTR: 99, ENOSYS: 78, ENOTCONN: 57, ENOTDIR: 20, ENOTEMPTY: 66, ENOTSOCK: 38,
    ENOTSUP: 45, ENOTTY: 25, ENXIO: 6, EOPNOTSUPP: 102, EOVERFLOW: 84, EPERM: 1, EPIPE: 32, EPROTO: 100, EPROTONOSUPPORT: 43, EPROTOTYPE: 41,
    ERANGE: 34, EROFS: 30, ESPIPE: 29, ESRCH: 3, ESTALE: 70, ETIME: 101, ETIMEDOUT: 60, ETXTBSY: 26, EWOULDBLOCK: 35, EXDEV: 18,
  } : {
    E2BIG: 7, EACCES: 13, EADDRINUSE: 98, EADDRNOTAVAIL: 99, EAFNOSUPPORT: 97, EAGAIN: 11, EALREADY: 114, EBADF: 9, EBADMSG: 74, EBUSY: 16,
    ECANCELED: 125, ECHILD: 10, ECONNABORTED: 103, ECONNREFUSED: 111, ECONNRESET: 104, EDEADLK: 35, EDESTADDRREQ: 89, EDOM: 33, EDQUOT: 122,
    EEXIST: 17, EFAULT: 14, EFBIG: 27, EHOSTUNREACH: 113, EIDRM: 43, EILSEQ: 84, EINPROGRESS: 115, EINTR: 4, EINVAL: 22, EIO: 5, EISCONN: 106,
    EISDIR: 21, ELOOP: 40, EMFILE: 24, EMLINK: 31, EMSGSIZE: 90, EMULTIHOP: 72, ENAMETOOLONG: 36, ENETDOWN: 100, ENETRESET: 102,
    ENETUNREACH: 101, ENFILE: 23, ENOBUFS: 105, ENODATA: 61, ENODEV: 19, ENOENT: 2, ENOEXEC: 8, ENOLCK: 37, ENOLINK: 67, ENOMEM: 12,
    ENOMSG: 42, ENOPROTOOPT: 92, ENOSPC: 28, ENOSR: 63, ENOSTR: 60, ENOSYS: 38, ENOTCONN: 107, ENOTDIR: 20, ENOTEMPTY: 39, ENOTSOCK: 88,
    ENOTSUP: 95, ENOTTY: 25, ENXIO: 6, EOPNOTSUPP: 95, EOVERFLOW: 75, EPERM: 1, EPIPE: 32, EPROTO: 71, EPROTONOSUPPORT: 93, EPROTOTYPE: 91,
    ERANGE: 34, EROFS: 30, ESPIPE: 29, ESRCH: 3, ESTALE: 116, ETIME: 62, ETIMEDOUT: 110, ETXTBSY: 26, EWOULDBLOCK: 11, EXDEV: 18,
  },
  signals: (isDarwin ? {
    SIGHUP: 1, SIGINT: 2, SIGQUIT: 3, SIGILL: 4, SIGTRAP: 5, SIGABRT: 6, SIGIOT: 6, SIGEMT: 7, SIGFPE: 8, SIGKILL: 9,
    SIGBUS: 10, SIGSEGV: 11, SIGSYS: 12, SIGPIPE: 13, SIGALRM: 14, SIGTERM: 15, SIGURG: 16, SIGSTOP: 17, SIGTSTP: 18, SIGCONT: 19,
    SIGCHLD: 20, SIGTTIN: 21, SIGTTOU: 22, SIGIO: 23, SIGXCPU: 24, SIGXFSZ: 25, SIGVTALRM: 26, SIGPROF: 27, SIGWINCH: 28,
    SIGINFO: 29, SIGUSR1: 30, SIGUSR2: 31,
  } : {
    SIGHUP: 1, SIGINT: 2, SIGQUIT: 3, SIGILL: 4, SIGTRAP: 5, SIGABRT: 6, SIGIOT: 6, SIGBUS: 7, SIGFPE: 8, SIGKILL: 9, SIGUSR1: 10,
    SIGSEGV: 11, SIGUSR2: 12, SIGPIPE: 13, SIGALRM: 14, SIGTERM: 15, SIGCHLD: 17, SIGSTKFLT: 16, SIGCONT: 18, SIGSTOP: 19, SIGTSTP: 20,
    SIGTTIN: 21, SIGTTOU: 22, SIGURG: 23, SIGXCPU: 24, SIGXFSZ: 25, SIGVTALRM: 26, SIGPROF: 27, SIGWINCH: 28, SIGIO: 29, SIGPOLL: 29,
    SIGPWR: 30, SIGSYS: 31,
  }) as Record<string, number>,
  priority: { PRIORITY_LOW: 19, PRIORITY_BELOW_NORMAL: 10, PRIORITY_NORMAL: 0, PRIORITY_ABOVE_NORMAL: -7, PRIORITY_HIGH: -14, PRIORITY_HIGHEST: -20 },
};
