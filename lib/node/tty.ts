// node:tty (v2 built-in module): port of Node 24's lib/tty.js and lib/internal/tty.js (getColorDepth / hasColors).
// ReadStream / WriteStream are net.Sockets over a TTY handle (internal/net.ts FdHandle + the termios natives of
// rt/tsn2_tty.h): raw mode as libuv's, restored at exit and when a signal kills the process; writes are synchronous
// (setBlocking(true), as Node does for terminals); 'resize' comes from process.stdout's SIGWINCH listener (internal/stdio.ts).
import { Socket, FdHandle, errnoException } from "./internal/net.ts";
import type { SocketConstructorOpts } from "./internal/net.ts";
import { codedRangeError, invalidArgType, outOfRange } from "./internal/errors.ts";
import { cursorTo, moveCursor, clearLine, clearScreenDown } from "./internal/readline_callbacks.ts";

declare function __tsn2_isatty(fd: number): boolean;
declare function __tsn2_tty_winsize(fd: number): number[] | number;
declare function __tsn2_tty_set_mode(fd: number, mode: number): number;
declare function __tsn2_guess_handle(fd: number): number;

export function isatty(fd: unknown): boolean {
  return typeof fd === "number" && Number.isInteger(fd) && fd >= 0 && fd <= 2147483647 && __tsn2_isatty(fd);
}

// Node's TTYWrap (src/tty_wrap.cc over uv_tty_t)
export class TTY extends FdHandle {
  __mode: number = 0;
  constructor(fd: number) {
    super(fd, true);
  }
  getWindowSize(out: number[]): number {
    const r = __tsn2_tty_winsize(this.fd);
    if (typeof r === "number") return r;
    out[0] = r[0];
    out[1] = r[1];
    return 0;
  }
  setRawMode(flag: boolean): number {
    const mode = flag ? 1 : 0;
    if (mode === this.__mode) return 0;
    const r = __tsn2_tty_set_mode(this.fd, mode);
    if (r === 0) this.__mode = mode;
    return r;
  }
}

function checkFd(fd: unknown): number {
  // `fd >> 0 !== fd || fd < 0`
  if (typeof fd !== "number" || (fd >> 0) !== fd || fd < 0) {
    throw codedRangeError("ERR_INVALID_FD", `"fd" must be a positive integer: ${String(fd)}`);
  }
  return fd;
}
// new TTY(fd, ctx): uv_tty_init refuses files and unknown descriptors (EINVAL) → ERR_TTY_INIT_FAILED (a SystemError)
function newTTY(fd: number): TTY {
  const kind = __tsn2_guess_handle(fd);
  if (kind === 1 || kind === 5) {
    const e = new Error("TTY initialization failed: uv_tty_init returned EINVAL (invalid argument)") as Error & Record<string, unknown>;
    e.name = "SystemError";
    e.code = "ERR_TTY_INIT_FAILED";
    e.info = { errno: -22, code: "EINVAL", message: "invalid argument", syscall: "uv_tty_init" };
    e.errno = -22;
    e.syscall = "uv_tty_init";
    throw e;
  }
  return new TTY(fd);
}

export class ReadStream extends Socket {
  isRaw: boolean;
  isTTY: boolean;
  constructor(fd: number, options?: SocketConstructorOpts) {
    const tty = newTTY(checkFd(fd));
    const o: SocketConstructorOpts = { readableHighWaterMark: 0, handle: tty, manualStart: true };
    if (options !== undefined && options !== null) Object.assign(o, options);
    super(o);
    this.isRaw = false;
    this.isTTY = true;
  }
  setRawMode(flag: unknown): this {
    const on = !!flag;
    const h = this._handle as TTY | null;
    const err = h === null ? 0 : h.setRawMode(on);
    if (err) {
      this.emit("error", errnoException(err, "setRawMode"));
      return this;
    }
    this.isRaw = on;
    return this;
  }
}

export class WriteStream extends Socket {
  declare columns: number;
  declare rows: number;
  declare isTTY: boolean;
  constructor(fd: number) {
    const tty = newTTY(checkFd(fd));
    super({ readableHighWaterMark: 0, handle: tty, manualStart: true });
    // Prevents interleaved or dropped stdout/stderr output for terminals.
    tty.setBlocking(true);
    const winSize = [0, 0];
    const err = tty.getWindowSize(winSize);
    if (!err) {
      this.columns = winSize[0];
      this.rows = winSize[1];
    }
  }
  getColorDepth(env?: Record<string, string | undefined>): number {
    return getColorDepth(env);
  }
  hasColors(count?: unknown, env?: unknown): boolean {
    return hasColors(count, env);
  }
  _refreshSize(): void {
    const oldCols = this.columns;
    const oldRows = this.rows;
    const winSize = [0, 0];
    const h = this._handle as TTY | null;
    const err = h === null ? -9 : h.getWindowSize(winSize);
    if (err) {
      this.emit("error", errnoException(err, "getWindowSize"));
      return;
    }
    const newCols = winSize[0];
    const newRows = winSize[1];
    if (oldCols !== newCols || oldRows !== newRows) {
      this.columns = newCols;
      this.rows = newRows;
      this.emit("resize");
    }
  }
  cursorTo(x: number, y?: unknown, callback?: (err?: Error | null) => void): boolean {
    return cursorTo(this, x, y, callback);
  }
  moveCursor(dx: number, dy: number, callback?: (err?: Error | null) => void): boolean {
    return moveCursor(this, dx, dy, callback);
  }
  clearLine(dir: number, callback?: (err?: Error | null) => void): boolean {
    return clearLine(this, dir, callback);
  }
  clearScreenDown(callback?: (err?: Error | null) => void): boolean {
    return clearScreenDown(this, callback);
  }
  getWindowSize(): number[] {
    return [this.columns, this.rows];
  }
}
// WriteStream.prototype.isTTY = true
Object.defineProperty(WriteStream.prototype, "isTTY", { value: true, writable: true, enumerable: true, configurable: true });

// ---- lib/internal/tty.js ----
const COLORS_2 = 1;
const COLORS_16 = 4;
const COLORS_256 = 8;
const COLORS_16m = 24;

const TERM_ENVS: Record<string, number> = {
  "eterm": COLORS_16,
  "cons25": COLORS_16,
  "console": COLORS_16,
  "cygwin": COLORS_16,
  "dtterm": COLORS_16,
  "gnome": COLORS_16,
  "hurd": COLORS_16,
  "jfbterm": COLORS_16,
  "konsole": COLORS_16,
  "kterm": COLORS_16,
  "mlterm": COLORS_16,
  "mosh": COLORS_16m,
  "putty": COLORS_16,
  "st": COLORS_16,
  "rxvt-unicode-24bit": COLORS_16m,
  "terminator": COLORS_16m,
  "xterm-kitty": COLORS_16m,
};
const CI_ENVS: [string, number][] = [
  ["APPVEYOR", COLORS_256],
  ["BUILDKITE", COLORS_256],
  ["CIRCLECI", COLORS_16m],
  ["DRONE", COLORS_256],
  ["GITEA_ACTIONS", COLORS_16m],
  ["GITHUB_ACTIONS", COLORS_16m],
  ["GITLAB_CI", COLORS_256],
  ["TRAVIS", COLORS_256],
];
const TERM_ENVS_REG_EXP: RegExp[] = [
  /ansi/,
  /color/,
  /linux/,
  /direct/,
  /^con[0-9]*x[0-9]/,
  /^rxvt/,
  /^screen/,
  /^xterm/,
  /^vt100/,
  /^vt220/,
];

let warned = false;
function warnOnDeactivatedColors(env: Record<string, string | undefined>): void {
  if (warned) return;
  let name = "";
  if (env.NODE_DISABLE_COLORS !== undefined) name = "NODE_DISABLE_COLORS";
  if (env.NO_COLOR !== undefined) {
    if (name !== "") name += "' and '";
    name += "NO_COLOR";
  }
  if (name !== "") {
    process.emitWarning(`The '${name}' env is ignored due to the 'FORCE_COLOR' env being set.`, "Warning");
    warned = true;
  }
}

export function getColorDepth(env?: Record<string, string | undefined>): number {
  const e = env === undefined ? process.env : env;
  if (e.FORCE_COLOR !== undefined) {
    switch (e.FORCE_COLOR) {
      case "":
      case "1":
      case "true":
        warnOnDeactivatedColors(e);
        return COLORS_16;
      case "2":
        warnOnDeactivatedColors(e);
        return COLORS_256;
      case "3":
        warnOnDeactivatedColors(e);
        return COLORS_16m;
      default:
        return COLORS_2;
    }
  }
  if (e.NODE_DISABLE_COLORS !== undefined || e.NO_COLOR !== undefined || e.TERM === "dumb") return COLORS_2;
  if (e.TMUX) return COLORS_16m;
  if ("TF_BUILD" in e && "AGENT_NAME" in e) return COLORS_16;
  if ("CI" in e) {
    for (const [name, colors] of CI_ENVS) {
      if (name in e) return colors;
    }
    if (e.CI_NAME === "codeship") return COLORS_256;
    return COLORS_2;
  }
  if ("TEAMCITY_VERSION" in e) {
    return /^(9\.(0*[1-9]\d*)\.|\d{2,}\.)/.exec(e.TEAMCITY_VERSION as string) !== null ? COLORS_16 : COLORS_2;
  }
  switch (e.TERM_PROGRAM) {
    case "iTerm.app":
      if (!e.TERM_PROGRAM_VERSION || /^[0-2]\./.exec(e.TERM_PROGRAM_VERSION) !== null) return COLORS_256;
      return COLORS_16m;
    case "HyperTerm":
    case "MacTerm":
      return COLORS_16m;
    case "Apple_Terminal":
      return COLORS_256;
  }
  if (e.COLORTERM === "truecolor" || e.COLORTERM === "24bit") return COLORS_16m;
  if (e.TERM) {
    if (/truecolor/.exec(e.TERM) !== null) return COLORS_16m;
    if (/^xterm-256/.exec(e.TERM) !== null) return COLORS_256;
    const termEnv = e.TERM.toLowerCase();
    if (TERM_ENVS[termEnv]) return TERM_ENVS[termEnv];
    for (const re of TERM_ENVS_REG_EXP) {
      if (re.exec(termEnv) !== null) return COLORS_16;
    }
  }
  if (e.COLORTERM) return COLORS_16;
  return COLORS_2;
}

export function hasColors(count?: unknown, env?: unknown): boolean {
  let c = count;
  let en = env;
  if (en === undefined && (c === undefined || (typeof c === "object" && c !== null))) {
    en = c;
    c = 16;
  } else {
    // validateInteger(count, 'count', 2)
    if (typeof c !== "number") throw invalidArgType("count", "number", c);
    if (!Number.isInteger(c)) throw outOfRange("count", "an integer", c);
    if (c < 2 || c > Number.MAX_SAFE_INTEGER) throw outOfRange("count", `>= 2 && <= ${Number.MAX_SAFE_INTEGER}`, c);
  }
  return (c as number) <= 2 ** getColorDepth(en as Record<string, string | undefined> | undefined);
}

export default { isatty, ReadStream, WriteStream };
