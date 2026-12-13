// readline.emitKeypressEvents: port of Node 24's lib/internal/readline/emitKeypressEvents.js and the emitKeys decoder of
// lib/internal/readline/utils.js ('keypress' (s, key) per key, escape sequences decoded; a lone ESC waits
// escapeCodeTimeout (500 ms) for the rest of a sequence).
import { StringDecoder } from "../string_decoder.ts";

const kEscape = "\x1b";
const KEYPRESS_DECODER = Symbol("keypress-decoder");
const ESCAPE_DECODER = Symbol("escape-decoder");
const ESCAPE_CODE_TIMEOUT = 500;
export const kSawKeyPress = Symbol("_sawKeyPress");

type Key = { sequence: string | null; name: string | undefined; ctrl: boolean; meta: boolean; shift: boolean; code?: string };
type Emitter = { emit(ev: string, ...a: unknown[]): unknown; [k: symbol]: any };

export function charLengthAt(str: string, i: number): number {
  if (str.length <= i) {
    // Pretend to move to the right. This is necessary to autocomplete while
    // moving to the right.
    return 1;
  }
  return (str.codePointAt(i) as number) >= 0x10000 ? 2 : 1;
}

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

const keyNames: Record<string, string> = {
  /* xterm/gnome ESC [ letter (with modifier) */
  "[P": "f1", "[Q": "f2", "[R": "f3", "[S": "f4",
  /* xterm/gnome ESC O letter (without modifier) */
  "OP": "f1", "OQ": "f2", "OR": "f3", "OS": "f4",
  /* xterm/rxvt ESC [ number ~ */
  "[11~": "f1", "[12~": "f2", "[13~": "f3", "[14~": "f4",
  /* paste bracket mode */
  "[200~": "paste-start", "[201~": "paste-end",
  /* from Cygwin and used in libuv */
  "[[A": "f1", "[[B": "f2", "[[C": "f3", "[[D": "f4", "[[E": "f5",
  /* common */
  "[15~": "f5", "[17~": "f6", "[18~": "f7", "[19~": "f8", "[20~": "f9", "[21~": "f10", "[23~": "f11", "[24~": "f12",
  /* xterm ESC [ letter */
  "[A": "up", "[B": "down", "[C": "right", "[D": "left", "[E": "clear", "[F": "end", "[H": "home",
  /* xterm/gnome ESC O letter */
  "OA": "up", "OB": "down", "OC": "right", "OD": "left", "OE": "clear", "OF": "end", "OH": "home",
  /* xterm/rxvt ESC [ number ~ */
  "[1~": "home", "[2~": "insert", "[3~": "delete", "[4~": "end", "[5~": "pageup", "[6~": "pagedown",
  /* putty */
  "[[5~": "pageup", "[[6~": "pagedown",
  /* rxvt */
  "[7~": "home", "[8~": "end",
};
// rxvt keys with modifiers: [name, shift (else ctrl)]
const modKeys: Record<string, [string, boolean]> = {
  "[a": ["up", true], "[b": ["down", true], "[c": ["right", true], "[d": ["left", true], "[e": ["clear", true],
  "[2$": ["insert", true], "[3$": ["delete", true], "[5$": ["pageup", true], "[6$": ["pagedown", true],
  "[7$": ["home", true], "[8$": ["end", true],
  "Oa": ["up", false], "Ob": ["down", false], "Oc": ["right", false], "Od": ["left", false], "Oe": ["clear", false],
  "[2^": ["insert", false], "[3^": ["delete", false], "[5^": ["pageup", false], "[6^": ["pagedown", false],
  "[7^": ["home", false], "[8^": ["end", false],
  /* misc. */
  "[Z": ["tab", true],
};

/*
 * Some patterns seen in terminal key escape codes, derived from combos seen
 * at http://www.midnight-commander.org/browser/lib/tty/key.c
 *
 * ESC letter
 * ESC [ letter
 * ESC [ modifier letter
 * ESC [ 1 ; modifier letter
 * ESC [ num char
 * ESC [ num ; modifier char
 * ESC O letter
 * ESC O modifier letter
 * ESC O 1 ; modifier letter
 * ESC N letter
 * ESC [ [ num ; modifier char
 * ESC [ [ 1 ; modifier letter
 * ESC ESC [ num char
 * ESC ESC O letter
 *
 * - char is usually ~ but $ and ^ also happen with rxvt
 * - modifier is 1 +
 *               (shift     * 1) +
 *               (left_alt  * 2) +
 *               (ctrl      * 4) +
 *               (right_alt * 8)
 * - two leading ESCs apparently mean the same as one leading ESC
 */
function* emitKeys(stream: Emitter): Generator<undefined, void, string> {
  while (true) {
    let ch: string = yield;
    let s = ch;
    let escaped = false;
    const key: Key = {
      sequence: null,
      name: undefined,
      ctrl: false,
      meta: false,
      shift: false,
    };

    if (ch === kEscape) {
      escaped = true;
      s += (ch = yield);

      if (ch === kEscape) {
        s += (ch = yield);
      }
    }

    if (escaped && (ch === "O" || ch === "[")) {
      // ANSI escape sequence
      let code = ch;
      let modifier = 0;

      if (ch === "O") {
        // ESC O letter
        // ESC O modifier letter
        s += (ch = yield);

        if (isDigit(ch)) {
          modifier = (Number(ch) >> 0) - 1;
          s += (ch = yield);
        }

        code += ch;
      } else if (ch === "[") {
        // ESC [ letter
        // ESC [ modifier letter
        // ESC [ [ modifier letter
        // ESC [ [ num char
        s += (ch = yield);

        if (ch === "[") {
          // \x1b[[A
          //      ^--- escape codes might have a second bracket
          code += ch;
          s += (ch = yield);
        }

        // We buffer just enough data to get a complete ascii sequence:
        // `\x1b[24;5~` is { code: '[24~', modifier: 5 }, `\x1b[1;5H` is { code: '[H', modifier: 5 }
        const cmdStart = s.length - 1;

        // Skip one or two leading digits
        if (isDigit(ch)) {
          s += (ch = yield);

          if (isDigit(ch)) {
            s += (ch = yield);

            if (isDigit(ch)) {
              s += (ch = yield);
            }
          }
        }

        // skip modifier
        if (ch === ";") {
          s += (ch = yield);

          if (isDigit(ch)) {
            s += yield;
          }
        }

        // We buffered enough data, now trying to extract code and modifier from it
        const cmd = s.slice(cmdStart);
        let match: RegExpExecArray | null;

        if ((match = /^(?:(\d\d?)(?:;(\d))?([~^$])|(\d{3}~))$/.exec(cmd))) {
          if (match[4]) {
            code += match[4];
          } else {
            code += match[1] + match[3];
            modifier = (Number(match[2] || 1)) - 1;
          }
        } else if ((match = /^((\d;)?(\d))?([A-Za-z])$/.exec(cmd))) {
          code += match[4];
          modifier = (Number(match[3] || 1)) - 1;
        } else {
          code += cmd;
        }
      }

      // Parse the key modifier
      key.ctrl = !!(modifier & 4);
      key.meta = !!(modifier & 10);
      key.shift = !!(modifier & 1);
      key.code = code;

      // Parse the key itself
      const name = keyNames[code];
      if (name !== undefined) {
        key.name = name;
      } else {
        const m = modKeys[code];
        if (m !== undefined) {
          key.name = m[0];
          if (m[1]) key.shift = true;
          else key.ctrl = true;
        } else {
          key.name = "undefined";
        }
      }
    } else if (ch === "\r") {
      // carriage return
      key.name = "return";
      key.meta = escaped;
    } else if (ch === "\n") {
      // Enter, should have been called linefeed
      key.name = "enter";
      key.meta = escaped;
    } else if (ch === "\t") {
      // tab
      key.name = "tab";
      key.meta = escaped;
    } else if (ch === "\b" || ch === "\x7f") {
      // backspace or ctrl+h
      key.name = "backspace";
      key.meta = escaped;
    } else if (ch === kEscape) {
      // escape key
      key.name = "escape";
      key.meta = escaped;
    } else if (ch === " ") {
      key.name = "space";
      key.meta = escaped;
    } else if (!escaped && ch <= "\x1a") {
      // ctrl+letter
      key.name = String.fromCharCode(ch.charCodeAt(0) + "a".charCodeAt(0) - 1);
      key.ctrl = true;
    } else if (/^[0-9A-Za-z]$/.exec(ch) !== null) {
      // Letter, number, shift+letter
      key.name = ch.toLowerCase();
      key.shift = /^[A-Z]$/.exec(ch) !== null;
      key.meta = escaped;
    } else if (escaped) {
      // Escape sequence timeout
      key.name = ch.length ? undefined : "escape";
      key.meta = true;
    }

    key.sequence = s;

    if (s.length !== 0 && (key.name !== undefined || escaped)) {
      /* Named character or sequence */
      stream.emit("keypress", escaped ? undefined : s, key);
    } else if (charLengthAt(s, 0) === s.length) {
      /* Single unnamed character, e.g. "." */
      stream.emit("keypress", s, key);
    }
    /* Unrecognized or broken escape sequence, don't emit anything */
  }
}

type KeyStream = Emitter & {
  listenerCount(ev: string): number;
  on(ev: string, f: (...a: any[]) => void): unknown;
  removeListener(ev: string, f: (...a: any[]) => void): unknown;
};

export function emitKeypressEvents(streamArg: unknown, ifaceArg?: unknown): void {
  const stream = streamArg as KeyStream;
  const iface = (ifaceArg === undefined ? {} : ifaceArg) as Record<string | symbol, any>;
  if (stream[KEYPRESS_DECODER]) return;

  stream[KEYPRESS_DECODER] = new StringDecoder("utf8");

  stream[ESCAPE_DECODER] = emitKeys(stream);
  stream[ESCAPE_DECODER].next();

  const triggerEscape = (): void => {
    stream[ESCAPE_DECODER].next("");
  };
  const escapeCodeTimeout: number = iface.escapeCodeTimeout === undefined ? ESCAPE_CODE_TIMEOUT : iface.escapeCodeTimeout;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const onData = (input: unknown): void => {
    if (stream.listenerCount("keypress") > 0) {
      const string: string = stream[KEYPRESS_DECODER].write(input);
      if (string) {
        clearTimeout(timeoutId);

        // This supports characters of length 2.
        iface[kSawKeyPress] = charLengthAt(string, 0) === string.length;
        iface.isCompletionEnabled = false;

        let length = 0;
        for (let i = 0; i < string.length; ) {
          const character = string.slice(i, i + charLengthAt(string, i));
          i += character.length;
          length += character.length;
          if (length === string.length) {
            iface.isCompletionEnabled = true;
          }

          try {
            stream[ESCAPE_DECODER].next(character);
            // Escape letter at the tail position
            if (length === string.length && character === kEscape) {
              timeoutId = setTimeout(triggerEscape, escapeCodeTimeout);
            }
          } catch (err) {
            // If the generator throws (it could happen in the `keypress`
            // event), we need to restart it.
            stream[ESCAPE_DECODER] = emitKeys(stream);
            stream[ESCAPE_DECODER].next();
            throw err;
          }
        }
      }
    } else {
      // Nobody's watching anyway
      stream.removeListener("data", onData);
      stream.on("newListener", onNewListener);
    }
  };

  const onNewListener = (event: unknown): void => {
    if (event === "keypress") {
      stream.on("data", onData);
      stream.removeListener("newListener", onNewListener);
    }
  };

  if (stream.listenerCount("keypress") > 0) {
    stream.on("data", onData);
  } else {
    stream.on("newListener", onNewListener);
  }
}
