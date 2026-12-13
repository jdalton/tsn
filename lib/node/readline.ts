// node:readline — Interface (internal/readline_interface.ts, a port of Node 24's) with Node's callback-style question and
// completer, and node:readline/promises' Interface and Readline. createInterface on a terminal edits the line (raw mode, history,
// completion, undo); otherwise lines are read from the input stream.
import { addAbortListener } from "./events.ts";
import { AbortError, invalidArgType, outOfRange, validateAbortSignal } from "./internal/errors.ts";
import { clearLine, clearScreenDown, cursorTo, moveCursor } from "./internal/readline_callbacks.ts";
import { ReadlineBase, kQuestion, kQuestionCancel, kQuestionReject, kTabCompleter } from "./internal/readline_interface.ts";
import { emitKeypressEvents } from "./internal/readline_keys.ts";
import { validateBoolean, validateNumber } from "./internal/validators.ts";

declare function __tsn2_inspect(v: unknown): string;

export class Interface extends ReadlineBase {
  constructor(input: any, output?: any, completer?: any, terminal?: any) {
    let c = completer;
    if (input?.input && typeof input.completer === "function" && input.completer.length !== 2) {
      const sync = input.completer;
      input.completer = (v: string, cb: any) => cb(null, sync(v));
    } else if (typeof c === "function" && c.length !== 2) {
      const sync = c;
      c = (v: string, cb: any) => cb(null, sync(v));
    }
    super(input, output, c, terminal);
    if (this.terminal && process.env.TERM === "dumb") this._ttyWrite = (s: any, key: any) => ttyWriteDumb(this, s, key);
  }

  // question(query[, options], cb): the query is the prompt; the next line goes to cb (no "line" event)
  question(query: string, options?: any, cb?: any): void {
    let f = typeof options === "function" ? options : cb;
    const signal = options !== null && typeof options === "object" ? options.signal : undefined;
    if (signal) {
      validateAbortSignal(signal, "options.signal");
      if (signal.aborted) return;
      const disposable = addAbortListener(signal, () => {
        this[kQuestionCancel]();
      });
      const originalCb = f;
      f = typeof f === "function"
        ? (answer: string) => {
            disposable[Symbol.dispose]();
            return originalCb(answer);
          }
        : () => disposable[Symbol.dispose]();
    }
    if (typeof f === "function") this[kQuestion](query, f);
  }

  _tabComplete(lastKeypressWasTab: boolean): any {
    // the completer takes a callback here
    this.pause();
    const string = this.line.slice(0, this.cursor);
    this.completer(string, (err: unknown, value: any) => {
      this.resume();
      if (err) {
        this._writeToOutput(`Tab completion error: ${__tsn2_inspect(err)}`);
        return;
      }
      this[kTabCompleter](lastKeypressWasTab, value);
    });
  }
}

// util.promisify(rl.question)
(Interface.prototype.question as any)[Symbol.for("nodejs.util.promisify.custom")] = function question(this: Interface, query: string, optionsArg?: any): Promise<string> {
  const options = optionsArg === null || typeof optionsArg !== "object" ? {} : optionsArg;
  if (options.signal?.aborted) return Promise.reject(new AbortError(undefined, options.signal.reason));
  return new Promise((resolve, reject) => {
    let cb: any = resolve;
    if (options.signal) {
      const disposable = addAbortListener(options.signal, () => {
        reject(new AbortError(undefined, options.signal.reason));
      });
      cb = (answer: string) => {
        disposable[Symbol.dispose]();
        resolve(answer);
      };
    }
    this.question(query, options, cb);
  });
};

// TERM=dumb: no cursor movement
function ttyWriteDumb(rl: Interface, s: any, keyArg: any): void {
  const key = keyArg || {};
  if (key.name === "escape") return;
  if (rl._sawReturnAt && key.name !== "enter") rl._sawReturnAt = 0;
  if (key.ctrl) {
    if (key.name === "c") {
      if (rl.listenerCount("SIGINT") > 0) rl.emit("SIGINT");
      else rl.close(); // This readline instance is finished
      return;
    } else if (key.name === "d") {
      rl.close();
      return;
    }
  }
  switch (key.name) {
    case "return": // Carriage return, i.e. \r
      rl._sawReturnAt = Date.now();
      rl._line();
      break;
    case "enter":
      // When key interval > crlfDelay
      if (rl._sawReturnAt === 0 || Date.now() - rl._sawReturnAt > rl.crlfDelay) rl._line();
      rl._sawReturnAt = 0;
      break;
    default:
      if (typeof s === "string" && s) {
        rl.line += s;
        rl.cursor += s.length;
        rl._writeToOutput(s);
      }
  }
}

export function createInterface(input: any, output?: any, completer?: any, terminal?: any): Interface {
  return new Interface(input, output, completer, terminal);
}
export { clearLine, clearScreenDown, cursorTo, emitKeypressEvents, moveCursor };

// ---- node:readline/promises (re-exported there) ----
export class PromisesInterface extends ReadlineBase {
  question(query: string, options?: any): Promise<string> {
    return new Promise((resolve, reject) => {
      let cb: any = resolve;
      const signal = options?.signal;
      if (signal) {
        validateAbortSignal(signal, "options.signal");
        if (signal.aborted) {
          reject(new AbortError(undefined, signal.reason));
          return;
        }
        const disposable = addAbortListener(signal, () => {
          this[kQuestionCancel]();
          reject(new AbortError(undefined, signal.reason));
        });
        cb = (answer: string) => {
          disposable[Symbol.dispose]();
          resolve(answer);
        };
      }
      this[kQuestionReject] = reject;
      this[kQuestion](query, cb);
    });
  }
}
Object.defineProperty(PromisesInterface, "name", { value: "Interface", configurable: true });
export function createPromisesInterface(input: any, output?: any, completer?: any, terminal?: any): PromisesInterface {
  return new PromisesInterface(input, output, completer, terminal);
}

function validateInteger(value: unknown, name: string, min: number = Number.MIN_SAFE_INTEGER, max: number = Number.MAX_SAFE_INTEGER): void {
  validateNumber(value, name);
  if (!Number.isInteger(value)) throw outOfRange(name, "an integer", value);
  if ((value as number) < min || (value as number) > max) throw outOfRange(name, `>= ${min} && <= ${max}`, value);
}

// cursor and screen operations collected until commit()
export class Readline {
  #autoCommit: boolean = false;
  #stream: any;
  #todo: string[] = [];

  constructor(stream: any, options?: any) {
    if (stream === null || stream === undefined || typeof stream.write !== "function" || typeof stream.on !== "function") throw invalidArgType("stream", "Writable", stream);
    this.#stream = stream;
    if (options?.autoCommit != null) {
      validateBoolean(options.autoCommit, "options.autoCommit");
      this.#autoCommit = options.autoCommit;
    }
  }
  #put(data: string): this {
    if (this.#autoCommit) process.nextTick(() => this.#stream.write(data));
    else this.#todo.push(data);
    return this;
  }
  cursorTo(x: number, y?: number): this {
    validateInteger(x, "x");
    if (y != null) validateInteger(y, "y");
    return this.#put(y == null ? `\u001b[${x + 1}G` : `\u001b[${y + 1};${x + 1}H`);
  }
  moveCursor(dx: number, dy: number): this {
    if (!(dx || dy)) return this;
    validateInteger(dx, "dx");
    validateInteger(dy, "dy");
    let data = "";
    if (dx < 0) data += `\u001b[${-dx}D`;
    else if (dx > 0) data += `\u001b[${dx}C`;
    if (dy < 0) data += `\u001b[${-dy}A`;
    else if (dy > 0) data += `\u001b[${dy}B`;
    return this.#put(data);
  }
  clearLine(dir: number): this {
    validateInteger(dir, "dir", -1, 1);
    return this.#put(dir < 0 ? "\u001b[1K" : dir > 0 ? "\u001b[0K" : "\u001b[2K");
  }
  clearScreenDown(): this {
    return this.#put("\u001b[0J");
  }
  commit(): Promise<void> {
    return new Promise((resolve) => {
      this.#stream.write(this.#todo.join(""), () => resolve());
      this.#todo = [];
    });
  }
  rollback(): this {
    this.#todo = [];
    return this;
  }
}
export const promises = { Interface: PromisesInterface, Readline, createInterface: createPromisesInterface };

export default {
  Interface,
  clearLine,
  clearScreenDown,
  createInterface,
  cursorTo,
  emitKeypressEvents,
  moveCursor,
  promises,
};
