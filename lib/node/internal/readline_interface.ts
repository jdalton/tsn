// readline's Interface: a port of Node 24's lib/internal/readline/interface.js (InterfaceConstructor + Interface) and of the
// in-memory part of lib/internal/repl/history.js. Both node:readline's Interface and node:readline/promises' extend it.
// The methods Node keeps under symbols and republishes with an underscore (`_ttyWrite`, `_refreshLine`, `_writeToOutput`, ...) have
// only the underscore name here: programs override those (a hidden password prompt replaces `_writeToOutput`).
import { EventEmitter, addAbortListener, kFirstEventParam, on as eventsOn } from "../events.ts";
import { StringDecoder } from "../string_decoder.ts";
import { stripVTControlCharacters } from "../util.ts";
import { AbortError, codedError, invalidArgType, invalidArgValue, outOfRange, validateAbortSignal } from "./errors.ts";
import { clearScreenDown, cursorTo, moveCursor } from "./readline_callbacks.ts";
import { charLengthAt, emitKeypressEvents } from "./readline_keys.ts";
import { validateNumber, validateString } from "./validators.ts";

declare function __tsn2_string_width(s: string): number;
declare function __tsn2_inspect(v: unknown): string;

const kMaxUndoRedoStackSize = 2048;
const kMincrlfDelay = 100;
// \r\n, \n, \r followed by something other than \n, \u2028, \u2029
const lineEnding = /\r?\n|\r(?!\n)|\u2028|\u2029/g;
// GNU readline library - keyseq-timeout is 500ms (default)
const ESCAPE_CODE_TIMEOUT = 500;
const kMaxLengthOfKillRing = 32;
const kMultilinePrompt = "| ";
const kHistorySize = 30;

export const kQuestionReject = Symbol("_questionReject");
export const kTabCompleter = Symbol("_tabCompleter");
export const kQuestion = Symbol("kQuestion");
export const kQuestionCancel = Symbol("kQuestionCancel");
const kLineObjectStream = Symbol("line object stream");
const kSubstringSearch = Symbol("kSubstringSearch");
const kIsMultiline = Symbol("_isMultiline");
const kUndoStack = Symbol("_undoStack");
const kRedoStack = Symbol("_redoStack");
const kKillRing = Symbol("_killRing");
const kKillRingCursor = Symbol("_killRingCursor");
const kYanking = Symbol("_yanking");
const kPreviousCursorCols = Symbol("_previousCursorCols");

function charLengthLeft(str: string, i: number): number {
  if (i <= 0) return 0;
  if ((i > 1 && (str.codePointAt(i - 2) as number) >= 0x10000) || (str.codePointAt(i - 1) as number) >= 0x10000) return 2;
  return 1;
}

function commonPrefix(strings: string[]): string {
  if (strings.length === 0) return "";
  if (strings.length === 1) return strings[0];
  const sorted = strings.slice().sort();
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  for (let i = 0; i < min.length; i++) {
    if (min[i] !== max[i]) return min.slice(0, i);
  }
  return min;
}

function reverseString(line: string, from: string = "\r", to: string = "\r"): string {
  const parts = line.split(from);
  let result = "";
  for (let i = parts.length - 1; i > 0; i--) result += parts[i] + to;
  return result + parts[0];
}

// the interface's input history (newest first)
class History {
  removeDuplicates: boolean;
  size: number;
  history: string[];
  index: number = -1;
  constructor(private context: ReadlineBase, options: any) {
    if (options.history !== undefined && !Array.isArray(options.history)) throw invalidArgType("history", "Array", options.history);
    if (options.size !== undefined) {
      validateNumber(options.size, "size");
      if (!(options.size >= 0)) throw outOfRange("size", ">= 0", options.size);
    }
    this.removeDuplicates = options.removeHistoryDuplicates || false;
    this.size = options.size ?? kHistorySize;
    this.history = options.history ?? [];
  }

  add(isMultiline: boolean): string {
    const line = this.context.line;
    if (line.length === 0) return "";
    // If the history is disabled then return the line
    if (this.size === 0) return line;
    // If the trimmed line is empty then return the line
    if (line.trim().length === 0) return line;
    // each line would be saved in the history while creating a new multiline, and we don't want that
    if (isMultiline && this.index === -1) this.history.shift();
    const normalizedLine = reverseString(line, "\n", "\r");
    if (this.history.length === 0 || this.history[0] !== normalizedLine) {
      if (this.removeDuplicates) {
        // Remove older history line if identical to new one
        const dupIndex = this.history.indexOf(normalizedLine);
        if (dupIndex !== -1) this.history.splice(dupIndex, 1);
      }
      this.history.unshift(normalizedLine);
      // Only store so many
      if (this.history.length > this.size) this.history.pop();
    }
    this.index = -1;
    const finalLine = isMultiline ? reverseString(this.history[0]) : this.history[0];
    // The listener could change the history object, possibly to remove the last added entry if it is sensitive
    this.context.emit("history", this.history);
    return finalLine;
  }

  canNavigateToNext(): boolean {
    return this.index > -1 && this.history.length > 0;
  }

  navigateToNext(substringSearch: string | null): string {
    const search = substringSearch || "";
    let index = this.index - 1;
    while (index >= 0 && (!this.history[index].startsWith(search) || this.context.line === this.history[index])) index--;
    this.index = index;
    if (index === -1) return search;
    return reverseString(this.history[index], "\r", "\n");
  }

  canNavigateToPrevious(): boolean {
    return this.history.length !== this.index && this.history.length > 0;
  }

  navigateToPrevious(substringSearch: string | null): string {
    const search = substringSearch || "";
    let index = this.index + 1;
    while (index < this.history.length && (!this.history[index].startsWith(search) || this.context.line === this.history[index])) index++;
    this.index = index;
    if (index === this.history.length) return search;
    return reverseString(this.history[index], "\r", "\n");
  }
}

type Pos = { rows: number; cols: number };

export class ReadlineBase extends EventEmitter {
  declare closed: any;
  declare paused: any;
  declare cursor: any;
  declare prevRows: any;
  declare terminal: any;
  declare input: any;
  declare output: any;
  declare completer: any;
  declare line: string;
  declare crlfDelay: number;
  declare isCompletionEnabled: boolean;
  declare escapeCodeTimeout: number;
  declare tabSize: number;
  declare historyManager: History;
  declare _sawReturnAt: number;
  declare _previousKey: any;
  declare _prompt: string;
  declare _oldPrompt: string;
  declare _decoder: any;
  declare _line_buffer: any;
  declare _questionCallback: any;
  declare [kQuestionReject]: any;
  declare [kLineObjectStream]: any;
  declare [kSubstringSearch]: string | null;
  declare [kIsMultiline]: boolean;
  declare [kUndoStack]: { text: string; cursor: number }[];
  declare [kRedoStack]: { text: string; cursor: number }[];
  declare [kKillRing]: string[];
  declare [kKillRingCursor]: number;
  declare [kYanking]: boolean;
  declare [kPreviousCursorCols]: number;

  constructor(inputArg: any, outputArg?: any, completerArg?: any, terminalArg?: any) {
    super();
    this._sawReturnAt = 0;
    this.isCompletionEnabled = true;
    this._previousKey = null;
    this.escapeCodeTimeout = ESCAPE_CODE_TIMEOUT;
    this.tabSize = 8;

    let input = inputArg;
    let output = outputArg;
    let completer = completerArg;
    let terminal = terminalArg;
    let crlfDelay: any;
    let prompt = "> ";
    let signal: any;
    let historyOptions: any;

    if (input?.input) {
      // An options object was given
      const o = input;
      output = o.output;
      completer = o.completer;
      terminal = o.terminal;
      signal = o.signal;
      historyOptions = { size: o.historySize, history: o.history, removeHistoryDuplicates: o.removeHistoryDuplicates };
      if (o.tabSize !== undefined) {
        validateNumber(o.tabSize, "tabSize");
        if (!Number.isInteger(o.tabSize)) throw outOfRange("tabSize", "an integer", o.tabSize);
        if (o.tabSize < 1 || o.tabSize > 4294967295) throw outOfRange("tabSize", ">= 1 && <= 4294967295", o.tabSize);
        this.tabSize = o.tabSize;
      }
      if (o.prompt !== undefined) prompt = o.prompt;
      if (o.escapeCodeTimeout !== undefined) {
        if (Number.isFinite(o.escapeCodeTimeout)) this.escapeCodeTimeout = o.escapeCodeTimeout;
        else throw invalidArgValue("input.escapeCodeTimeout", this.escapeCodeTimeout);
      }
      if (signal) validateAbortSignal(signal, "options.signal");
      crlfDelay = o.crlfDelay;
      input = o.input;
    }

    this.historyManager = new History(this, historyOptions ?? input);

    if (completer !== undefined && typeof completer !== "function") throw invalidArgValue("completer", completer);

    // Backwards compat; check the isTTY prop of the output stream when `terminal` was not specified
    if (terminal === undefined && !(output === null || output === undefined)) terminal = !!output.isTTY;

    this.line = "";
    this[kIsMultiline] = false;
    this[kSubstringSearch] = null;
    this.output = output;
    this.input = input;
    this[kUndoStack] = [];
    this[kRedoStack] = [];
    this[kPreviousCursorCols] = -1;
    this[kKillRing] = [];
    this[kKillRingCursor] = 0;
    this.crlfDelay = crlfDelay ? Math.max(kMincrlfDelay, crlfDelay) : kMincrlfDelay;
    this.completer = completer;
    this.setPrompt(prompt);
    this.terminal = !!terminal;
    this[kLineObjectStream] = undefined;

    const onerror = (err: unknown): void => {
      this.emit("error", err);
    };
    input.on("error", onerror);

    if (!this.terminal) {
      const ondata = (data: any): void => {
        this._normalWrite(data);
      };
      const onend = (): void => {
        if (typeof this._line_buffer === "string" && this._line_buffer.length > 0) this.emit("line", this._line_buffer);
        this.close();
      };
      input.on("data", ondata);
      input.on("end", onend);
      this.once("close", () => {
        input.removeListener("data", ondata);
        input.removeListener("error", onerror);
        input.removeListener("end", onend);
      });
      this._decoder = new StringDecoder("utf8");
    } else {
      const ontermend = (): void => {
        if (typeof this.line === "string" && this.line.length > 0) this.emit("line", this.line);
        this.close();
      };
      const onkeypress = (s: any, key: any): void => {
        this._ttyWrite(s, key);
        if (key?.sequence) {
          // If the key.sequence is half of a surrogate pair, refresh the line so the character is displayed appropriately.
          const ch = key.sequence.codePointAt(0);
          if (ch >= 0xd800 && ch <= 0xdfff) this._refreshLine();
        }
      };
      const onresize = (): void => {
        this._refreshLine();
      };
      emitKeypressEvents(input, this);
      // `input` usually refers to stdin
      input.on("keypress", onkeypress);
      input.on("end", ontermend);
      this._setRawMode(true);
      // Cursor position on the line.
      this.cursor = 0;
      if (output !== null && output !== undefined) output.on("resize", onresize);
      this.once("close", () => {
        input.removeListener("keypress", onkeypress);
        input.removeListener("error", onerror);
        input.removeListener("end", ontermend);
        if (output !== null && output !== undefined) output.removeListener("resize", onresize);
      });
    }

    if (signal) {
      const onAborted = (): void => this.close();
      if (signal.aborted) process.nextTick(onAborted);
      else {
        const disposable = addAbortListener(signal, onAborted);
        this.once("close", () => disposable[Symbol.dispose]());
      }
    }

    this.#setLine("");
    input.resume();
  }

  get history(): string[] {
    return this.historyManager.history;
  }
  set history(h: string[]) {
    this.historyManager.history = h;
  }
  get historyIndex(): number {
    return this.historyManager.index;
  }
  set historyIndex(i: number) {
    this.historyManager.index = i;
  }
  get historySize(): number {
    return this.historyManager.size;
  }

  get columns(): number {
    if (this.output?.columns) return this.output.columns;
    return Infinity;
  }

  setPrompt(prompt: string): void {
    this._prompt = prompt;
  }

  getPrompt(): string {
    return this._prompt;
  }

  _setRawMode(mode: boolean): any {
    const wasInRawMode = this.input.isRaw;
    if (typeof this.input.setRawMode === "function") this.input.setRawMode(mode);
    return wasInRawMode;
  }

  prompt(preserveCursor?: boolean): void {
    if (this.paused) this.resume();
    if (this.terminal && process.env.TERM !== "dumb") {
      if (!preserveCursor) this.cursor = 0;
      this._refreshLine();
    } else {
      this._writeToOutput(this._prompt);
    }
  }

  [kQuestion](query: string, cb: (answer: string) => unknown): void {
    if (this.closed) throw useAfterClose();
    if (this._questionCallback) {
      this.prompt();
    } else {
      this._oldPrompt = this._prompt;
      this.setPrompt(query);
      this._questionCallback = cb;
      this.prompt();
    }
  }

  #setLine(line: string): void {
    this.line = line;
    this[kIsMultiline] = line.includes("\n");
  }

  _onLine(line: string): void {
    if (this._questionCallback) {
      const cb = this._questionCallback;
      this._questionCallback = null;
      this.setPrompt(this._oldPrompt);
      cb(line);
    } else {
      this.emit("line", line);
    }
  }

  #beforeEdit(oldText: string, oldCursor: number): void {
    if (this[kUndoStack].push({ text: oldText, cursor: oldCursor }) > kMaxUndoRedoStackSize) this[kUndoStack].shift();
  }

  [kQuestionCancel](): void {
    if (this._questionCallback) {
      this._questionCallback = null;
      this.setPrompt(this._oldPrompt);
      this.clearLine();
    }
  }

  _writeToOutput(stringToWrite: string): void {
    validateString(stringToWrite, "stringToWrite");
    if (this.output !== null && this.output !== undefined) this.output.write(stringToWrite);
  }

  _addHistory(): string {
    return this.historyManager.add(this[kIsMultiline]);
  }

  _refreshLine(): void {
    // line length
    const line = this._prompt + this.line;
    const dispPos = this._getDisplayPos(line);
    const lineCols = dispPos.cols;
    const lineRows = dispPos.rows;

    // cursor position
    const cursorPos = this.getCursorPos();

    // First move to the bottom of the current line, based on cursor pos
    const prevRows = this.prevRows || 0;
    if (prevRows > 0) moveCursor(this.output, 0, -prevRows);

    // Cursor to left edge.
    cursorTo(this.output, 0);
    // erase data
    clearScreenDown(this.output);

    if (this[kIsMultiline]) {
      const lines = this.line.split("\n");
      // Write first line with normal prompt
      this._writeToOutput(this._prompt + lines[0]);
      // For continuation lines, add the "|" prefix
      for (let i = 1; i < lines.length; i++) this._writeToOutput(`\n${kMultilinePrompt}` + lines[i]);
    } else {
      // Write the prompt and the current buffer content.
      this._writeToOutput(line);
    }

    // Force terminal to allocate a new line
    if (lineCols === 0) this._writeToOutput(" ");

    // Move cursor to original position.
    cursorTo(this.output, cursorPos.cols);

    const diff = lineRows - cursorPos.rows;
    if (diff > 0) moveCursor(this.output, 0, -diff);

    this.prevRows = cursorPos.rows;
  }

  close(): void {
    if (this.closed) return;
    this.pause();
    if (this.terminal) this._setRawMode(false);
    this.closed = true;
    this.emit("close");
  }

  [Symbol.dispose](): void {
    this.close();
  }

  pause(): this | undefined {
    if (this.closed) throw useAfterClose();
    if (this.paused) return;
    this.input.pause();
    this.paused = true;
    this.emit("pause");
    return this;
  }

  resume(): this | undefined {
    if (this.closed) throw useAfterClose();
    if (!this.paused) return;
    this.input.resume();
    this.paused = false;
    this.emit("resume");
    return this;
  }

  write(d: any, key?: any): void {
    if (this.closed) throw useAfterClose();
    if (this.paused) this.resume();
    if (this.terminal) this._ttyWrite(d, key);
    else this._normalWrite(d);
  }

  _normalWrite(b: any): void {
    if (b === undefined) return;
    let string: string = this._decoder.write(b);
    if (this._sawReturnAt && Date.now() - this._sawReturnAt <= this.crlfDelay) {
      if (string.codePointAt(0) === 10) string = string.slice(1);
      this._sawReturnAt = 0;
    }
    if (!string) return;

    const lines =
      string.includes("\r") || string.includes("\u2028") || string.includes("\u2029") ? string.split(lineEnding) : string.split("\n");
    const lastIndex = lines.length - 1;
    if (lastIndex === 0) {
      // No line endings this time, save what we have for next time.
      if (this._line_buffer) this._line_buffer += string;
      else this._line_buffer = string;
      return;
    }

    this._sawReturnAt = string.endsWith("\r") ? Date.now() : 0;

    let first = lines[0];
    if (this._line_buffer) first = this._line_buffer + first;
    // Either '' or (conceivably) the unfinished portion of the next line
    this._line_buffer = lines[lastIndex];
    this._onLine(first);
    for (let i = 1; i < lastIndex; i++) this._onLine(lines[i]);
  }

  _insertString(c: string): void {
    this.#beforeEdit(this.line, this.cursor);
    if (!this.isCompletionEnabled) {
      if (this.cursor < this.line.length) this.line = this.line.slice(0, this.cursor) + c + this.line.slice(this.cursor);
      else this.line += c;
      this.cursor += c.length;
      this._writeToOutput(c);
      return;
    }
    if (this.cursor < this.line.length) {
      this.#setLine(this.line.slice(0, this.cursor) + c + this.line.slice(this.cursor));
      this.cursor += c.length;
      this._refreshLine();
    } else {
      const oldPos = this.getCursorPos();
      this.line += c;
      this.cursor += c.length;
      const newPos = this.getCursorPos();
      if (oldPos.rows < newPos.rows) this._refreshLine();
      else this._writeToOutput(c);
    }
  }

  // (node:readline's Interface overrides this: its completer takes a callback)
  async _tabComplete(lastKeypressWasTab: boolean): Promise<void> {
    this.pause();
    const string = this.line.slice(0, this.cursor);
    let value: any;
    try {
      value = await this.completer(string);
    } catch (err) {
      this._writeToOutput(`Tab completion error: ${__tsn2_inspect(err)}`);
      return;
    } finally {
      this.resume();
    }
    this[kTabCompleter](lastKeypressWasTab, value);
  }

  [kTabCompleter](lastKeypressWasTab: boolean, value: any): void {
    const completions: string[] = value[0];
    const completeOn: string = value[1];
    // Result and the text that was completed.
    if (!completions || completions.length === 0) return;

    // If there is a common prefix to all matches, then apply that portion.
    const prefix = commonPrefix(completions.filter((e) => e !== ""));
    if (prefix.startsWith(completeOn) && prefix.length > completeOn.length) {
      this._insertString(prefix.slice(completeOn.length));
      return;
    } else if (!completeOn.startsWith(prefix)) {
      this.#setLine(this.line.slice(0, this.cursor - completeOn.length) + prefix + this.line.slice(this.cursor, this.line.length));
      this.cursor = this.cursor - completeOn.length + prefix.length;
      this._refreshLine();
      return;
    }

    if (!lastKeypressWasTab) return;

    this.#beforeEdit(this.line, this.cursor);

    // Apply/show completions.
    const completionsWidth = completions.map((e) => __tsn2_string_width(stripVTControlCharacters(e)));
    const width = Math.max(...completionsWidth) + 2; // 2 space padding
    let maxColumns = Math.floor(this.columns / width) || 1;
    if (maxColumns === Infinity) maxColumns = 1;
    let output = "\r\n";
    let lineIndex = 0;
    let whitespace = 0;
    for (let i = 0; i < completions.length; i++) {
      const completion = completions[i];
      if (completion === "" || lineIndex === maxColumns) {
        output += "\r\n";
        lineIndex = 0;
        whitespace = 0;
      } else {
        output += " ".repeat(whitespace);
      }
      if (completion !== "") {
        output += completion;
        whitespace = width - completionsWidth[i];
        lineIndex++;
      } else {
        output += "\r\n";
      }
    }
    if (lineIndex !== 0) output += "\r\n\r\n";
    this._writeToOutput(output);
    this._refreshLine();
  }

  // the length of the word before the cursor, with the spaces after it
  #wordLeftLength(): number {
    const reversed = Array.from(this.line.slice(0, this.cursor)).reverse().join("");
    return (/^\s*(?:[^\w\s]+|\w+)?/.exec(reversed) as RegExpExecArray)[0].length;
  }

  _wordLeft(): void {
    if (this.cursor > 0) this._moveCursor(-this.#wordLeftLength());
  }

  _wordRight(): void {
    if (this.cursor < this.line.length) {
      const match = /^(?:\s+|[^\w\s]+|\w+)\s*/.exec(this.line.slice(this.cursor)) as RegExpExecArray;
      this._moveCursor(match[0].length);
    }
  }

  _deleteLeft(): void {
    if (this.cursor > 0 && this.line.length > 0) {
      this.#beforeEdit(this.line, this.cursor);
      // The number of UTF-16 units comprising the character to the left
      const charSize = charLengthLeft(this.line, this.cursor);
      this.line = this.line.slice(0, this.cursor - charSize) + this.line.slice(this.cursor, this.line.length);
      this.cursor -= charSize;
      this._refreshLine();
    }
  }

  _deleteRight(): void {
    if (this.cursor < this.line.length) {
      this.#beforeEdit(this.line, this.cursor);
      const charSize = charLengthAt(this.line, this.cursor);
      this.line = this.line.slice(0, this.cursor) + this.line.slice(this.cursor + charSize, this.line.length);
      this._refreshLine();
    }
  }

  _deleteWordLeft(): void {
    if (this.cursor > 0) {
      this.#beforeEdit(this.line, this.cursor);
      const n = this.#wordLeftLength();
      const leading = this.line.slice(0, this.cursor).slice(0, this.cursor - n);
      this.line = leading + this.line.slice(this.cursor, this.line.length);
      this.cursor = leading.length;
      this._refreshLine();
    }
  }

  _deleteWordRight(): void {
    if (this.cursor < this.line.length) {
      this.#beforeEdit(this.line, this.cursor);
      const trailing = this.line.slice(this.cursor);
      const match = /^(?:\s+|\W+|\w+)\s*/.exec(trailing) as RegExpExecArray;
      this.line = this.line.slice(0, this.cursor) + trailing.slice(match[0].length);
      this._refreshLine();
    }
  }

  _deleteLineLeft(): void {
    this.#beforeEdit(this.line, this.cursor);
    const del = this.line.slice(0, this.cursor);
    this.#setLine(this.line.slice(this.cursor));
    this.cursor = 0;
    this.#pushToKillRing(del);
    this._refreshLine();
  }

  _deleteLineRight(): void {
    this.#beforeEdit(this.line, this.cursor);
    const del = this.line.slice(this.cursor);
    this.#setLine(this.line.slice(0, this.cursor));
    this.#pushToKillRing(del);
    this._refreshLine();
  }

  #pushToKillRing(del: string): void {
    const ring = this[kKillRing];
    if (!del || del === ring[0]) return;
    ring.unshift(del);
    this[kKillRingCursor] = 0;
    while (ring.length > kMaxLengthOfKillRing) ring.pop();
  }

  #yank(): void {
    if (this[kKillRing].length > 0) {
      this[kYanking] = true;
      this._insertString(this[kKillRing][this[kKillRingCursor]]);
    }
  }

  #yankPop(): void {
    if (!this[kYanking]) return;
    const ring = this[kKillRing];
    if (ring.length > 1) {
      const lastYank = ring[this[kKillRingCursor]];
      this[kKillRingCursor]++;
      if (this[kKillRingCursor] >= ring.length) this[kKillRingCursor] = 0;
      const currentYank = ring[this[kKillRingCursor]];
      const head = this.line.slice(0, this.cursor - lastYank.length);
      const tail = this.line.slice(this.cursor);
      this.#setLine(head + currentYank + tail);
      this.cursor = head.length + currentYank.length;
      this._refreshLine();
    }
  }

  clearLine(): void {
    this._moveCursor(+Infinity);
    this._writeToOutput("\r\n");
    this.#setLine("");
    this.cursor = 0;
    this.prevRows = 0;
  }

  _line(): void {
    const line = this._addHistory();
    this[kUndoStack] = [];
    this[kRedoStack] = [];
    this.clearLine();
    this._onLine(line);
  }

  #undo(): void {
    const entry = this[kUndoStack].pop();
    if (entry === undefined) return;
    this[kRedoStack].push({ text: this.line, cursor: this.cursor });
    this.#setLine(entry.text);
    this.cursor = entry.cursor;
    this._refreshLine();
  }

  #redo(): void {
    const entry = this[kRedoStack].pop();
    if (entry === undefined) return;
    this[kUndoStack].push({ text: this.line, cursor: this.cursor });
    this.#setLine(entry.text);
    this.cursor = entry.cursor;
    this._refreshLine();
  }

  #multilineMove(direction: number, splitLines: string[], pos: Pos): void {
    const { rows, cols } = pos;
    const curr = splitLines[rows];
    const down = direction === 1;
    const adj = splitLines[rows + direction];
    const promptLen = kMultilinePrompt.length;
    let amountToMove: number;
    // Clamp distance to end of current + prompt + next/prev line + newline
    const clamp = down ? curr.length - cols + promptLen + adj.length + 1 : -cols + 1;
    const shouldClamp = cols > adj.length + 1;

    if (shouldClamp) {
      if (this[kPreviousCursorCols] === -1) this[kPreviousCursorCols] = cols;
      amountToMove = clamp;
    } else {
      if (down) amountToMove = curr.length + 1;
      else amountToMove = -adj.length - 1;
      if (this[kPreviousCursorCols] !== -1) {
        if (this[kPreviousCursorCols] <= adj.length) {
          amountToMove += this[kPreviousCursorCols] - cols;
          this[kPreviousCursorCols] = -1;
        } else {
          amountToMove = clamp;
        }
      }
    }
    this._moveCursor(amountToMove);
  }

  #moveDownOrHistoryNext(): void {
    const cursorPos = this.getCursorPos();
    const splitLines = this.line.split("\n");
    if (this[kIsMultiline] && cursorPos.rows < splitLines.length - 1) {
      this.#multilineMove(1, splitLines, cursorPos);
      return;
    }
    this[kPreviousCursorCols] = -1;
    this._historyNext();
  }

  _historyNext(): void {
    if (!this.historyManager.canNavigateToNext()) return;
    this.#beforeEdit(this.line, this.cursor);
    this.#setLine(this.historyManager.navigateToNext(this[kSubstringSearch]));
    this.cursor = this.line.length; // Set cursor to end of line.
    this._refreshLine();
  }

  #moveUpOrHistoryPrev(): void {
    const cursorPos = this.getCursorPos();
    if (this[kIsMultiline] && cursorPos.rows > 0) {
      const splitLines = this.line.split("\n");
      this.#multilineMove(-1, splitLines, cursorPos);
      return;
    }
    this[kPreviousCursorCols] = -1;
    this._historyPrev();
  }

  _historyPrev(): void {
    if (!this.historyManager.canNavigateToPrevious()) return;
    this.#beforeEdit(this.line, this.cursor);
    this.#setLine(this.historyManager.navigateToPrevious(this[kSubstringSearch]));
    this.cursor = this.line.length; // Set cursor to end of line.
    this._refreshLine();
  }

  // Returns the last character's display position of the given string
  _getDisplayPos(text: string): Pos {
    let offset = 0;
    const col = this.columns;
    let rows = 0;
    const str = stripVTControlCharacters(text);

    for (const char of str) {
      if (char === "\n") {
        // Rows must be incremented by 1 even if offset = 0 or col = +Infinity.
        rows += Math.ceil(offset / col) || 1;
        // Only add prefix offset for continuation lines in user input (not prompts)
        offset = this[kIsMultiline] ? kMultilinePrompt.length : 0;
        continue;
      }
      // Tabs must be aligned by an offset of the tab size.
      if (char === "\t") {
        offset += this.tabSize - (offset % this.tabSize);
        continue;
      }
      const width = __tsn2_string_width(char);
      if (width === 0 || width === 1) {
        offset += width;
      } else {
        // width === 2
        if ((offset + 1) % col === 0) offset++;
        offset += 2;
      }
    }

    const cols = offset % col;
    rows += (offset - cols) / col;
    return { cols, rows };
  }

  // the real position of the cursor in relation to the input prompt + string
  getCursorPos(): Pos {
    return this._getDisplayPos(this._prompt + this.line.slice(0, this.cursor));
  }
  _getCursorPos(): Pos {
    return this.getCursorPos();
  }

  // This function moves cursor dx places to the right (-dx for left) and refreshes the line if it is needed.
  _moveCursor(dx: number): void {
    if (dx === 0) return;
    const oldPos = this.getCursorPos();
    this.cursor += dx;

    // Bounds check
    if (this.cursor < 0) this.cursor = 0;
    else if (this.cursor > this.line.length) this.cursor = this.line.length;

    const newPos = this.getCursorPos();

    // Check if cursor stayed on the line.
    if (oldPos.rows === newPos.rows) moveCursor(this.output, newPos.cols - oldPos.cols, 0);
    else this._refreshLine();
  }

  // Handle a write from the tty
  _ttyWrite(s: any, keyArg?: any): void {
    const previousKey = this._previousKey;
    const key: any = keyArg || {};
    this._previousKey = key;
    let shouldResetPreviousCursorCols = true;

    // Reset yanking state unless we are doing yank pop.
    if (!key.meta || key.name !== "y") this[kYanking] = false;

    // Activate or deactivate substring search.
    if ((key.name === "up" || key.name === "down") && !key.ctrl && !key.meta && !key.shift) {
      if (this[kSubstringSearch] === null && !this[kIsMultiline]) this[kSubstringSearch] = this.line.slice(0, this.cursor);
    } else if (this[kSubstringSearch] !== null) {
      this[kSubstringSearch] = null;
      // Reset the index in case there's no match.
      if (this.history.length === this.historyIndex) this.historyIndex = -1;
    }

    // Undo & Redo
    if (typeof key.sequence === "string") {
      switch (key.sequence.codePointAt(0)) {
        case 0x1f:
          this.#undo();
          return;
        case 0x1e:
          this.#redo();
          return;
        default:
          break;
      }
    }

    // Ignore escape key
    if (key.name === "escape") return;

    if (key.ctrl && key.shift) {
      /* Control and shift pressed */
      switch (key.name) {
        case "backspace":
          this._deleteLineLeft();
          break;
        case "delete":
          this._deleteLineRight();
          break;
      }
    } else if (key.ctrl) {
      /* Control key pressed */
      switch (key.name) {
        case "c":
          if (this.listenerCount("SIGINT") > 0) {
            this.emit("SIGINT");
          } else {
            // This readline instance is finished
            this.close();
            this[kQuestionReject]?.(new AbortError("Aborted with Ctrl+C"));
          }
          break;
        case "h": // delete left
          this._deleteLeft();
          break;
        case "d": // delete right or EOF
          if (this.cursor === 0 && this.line.length === 0) {
            // This readline instance is finished
            this.close();
            this[kQuestionReject]?.(new AbortError("Aborted with Ctrl+D"));
          } else if (this.cursor < this.line.length) {
            this._deleteRight();
          }
          break;
        case "u": // Delete from current to start of line
          this._deleteLineLeft();
          break;
        case "k": // Delete from current to end of line
          this._deleteLineRight();
          break;
        case "a": // Go to the start of the line
          this._moveCursor(-Infinity);
          break;
        case "e": // Go to the end of the line
          this._moveCursor(+Infinity);
          break;
        case "b": // back one character
          this._moveCursor(-charLengthLeft(this.line, this.cursor));
          break;
        case "f": // Forward one character
          this._moveCursor(+charLengthAt(this.line, this.cursor));
          break;
        case "l": // Clear the whole screen
          cursorTo(this.output, 0, 0);
          clearScreenDown(this.output);
          this._refreshLine();
          break;
        case "n": // next history item
          this._historyNext();
          break;
        case "p": // Previous history item
          this._historyPrev();
          break;
        case "y": // Yank killed string
          this.#yank();
          break;
        case "z":
          if (process.platform === "win32") break;
          if (this.listenerCount("SIGTSTP") > 0) {
            this.emit("SIGTSTP");
          } else {
            process.once("SIGCONT", () => {
              // Don't raise events if stream has already been abandoned.
              if (!this.paused) {
                // Stream must be paused and resumed after SIGCONT to catch SIGINT, SIGTSTP, and EOF.
                this.pause();
                this.emit("SIGCONT");
              }
              // Explicitly re-enable "raw mode" and move the cursor to the correct position.
              this._setRawMode(true);
              this._refreshLine();
            });
            this._setRawMode(false);
            process.kill(process.pid, "SIGTSTP");
          }
          break;
        case "w": // Delete backwards to a word boundary
        case "backspace":
          this._deleteWordLeft();
          break;
        case "delete": // Delete forward to a word boundary
          this._deleteWordRight();
          break;
        case "left":
          this._wordLeft();
          break;
        case "right":
          this._wordRight();
          break;
      }
    } else if (key.meta) {
      /* Meta key pressed */
      switch (key.name) {
        case "b": // backward word
          this._wordLeft();
          break;
        case "f": // forward word
          this._wordRight();
          break;
        case "d": // delete forward word
        case "delete":
          this._deleteWordRight();
          break;
        case "backspace": // Delete backwards to a word boundary
          this._deleteWordLeft();
          break;
        case "y": // Doing yank pop
          this.#yankPop();
          break;
      }
    } else {
      /* No modifier keys used */

      // \r bookkeeping is only relevant if a \n comes right after.
      if (this._sawReturnAt && key.name !== "enter") this._sawReturnAt = 0;

      switch (key.name) {
        case "return": // Carriage return, i.e. \r
          this._sawReturnAt = Date.now();
          this._line();
          break;
        case "enter":
          // When key interval > crlfDelay
          if (this._sawReturnAt === 0 || Date.now() - this._sawReturnAt > this.crlfDelay) this._line();
          this._sawReturnAt = 0;
          break;
        case "backspace":
          this._deleteLeft();
          break;
        case "delete":
          this._deleteRight();
          break;
        case "left":
          // Obtain the code point to the left
          this._moveCursor(-charLengthLeft(this.line, this.cursor));
          break;
        case "right":
          this._moveCursor(+charLengthAt(this.line, this.cursor));
          break;
        case "home":
          this._moveCursor(-Infinity);
          break;
        case "end":
          this._moveCursor(+Infinity);
          break;
        case "up":
          shouldResetPreviousCursorCols = false;
          this.#moveUpOrHistoryPrev();
          break;
        case "down":
          shouldResetPreviousCursorCols = false;
          this.#moveDownOrHistoryNext();
          break;
        default:
          // If tab completion enabled, do that...
          if (key.name === "tab" && typeof this.completer === "function" && this.isCompletionEnabled) {
            this._tabComplete(previousKey && previousKey.name === "tab");
            break;
          }
          if (typeof s === "string" && s) this.#insertText(s);
      }
    }
    if (shouldResetPreviousCursorCols) this[kPreviousCursorCols] = -1;
  }

  // typed or pasted text: each line ending in it ends the line
  #insertText(s: string): void {
    // Keep track of the end of the last match.
    let lastIndex = 0;
    for (const m of s.matchAll(lineEnding)) {
      this._insertString(s.slice(lastIndex, m.index));
      lastIndex = (m.index as number) + m[0].length;
      this._line();
    }
    // This ensures that the last line is written if it doesn't end in a newline.
    this._insertString(s.slice(lastIndex));
  }

  // an async iterator over the lines
  [Symbol.asyncIterator](): AsyncIterableIterator<string> {
    if (this[kLineObjectStream] === undefined) {
      this[kLineObjectStream] = eventsOn(this, "line", { close: ["close"], highWaterMark: 1024, [kFirstEventParam]: true });
    }
    return this[kLineObjectStream];
  }
}

function useAfterClose(): Error {
  return codedError("ERR_USE_AFTER_CLOSE", "readline was closed");
}
