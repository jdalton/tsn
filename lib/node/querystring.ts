// node:querystring (v2 built-in module): v1's port of Node 24's lib/querystring.js (lib/node/querystring.ts; its notes on
// Node's byte-level decoding apply). parse returns an object without a prototype, as Node's.
import { Buffer } from "./buffer.ts";
declare function __tsn2_null_object(): any;
export type ParsedUrlQuery = Record<string, string | string[]>;
// What stringify() accepts: values are converted the way Node's stringifyPrimitive does (number and bigint with String(), boolean as
// "true"/"false", everything else as the empty string); an array writes one key=value pair per element.
export type ParsedUrlQueryInput = Record<string, string | number | boolean | bigint | ReadonlyArray<string | number | boolean | bigint> | null | undefined>;

export interface ParseOptions {
  maxKeys?: number;
  decodeURIComponent?: (str: string) => string;
}

export interface StringifyOptions {
  encodeURIComponent?: (str: string) => string;
}

const CHAR_PERCENT = 0x25;

function hexval(c: number): number {
  if (c >= 0x30 && c <= 0x39) return c - 0x30;
  if (c >= 0x61 && c <= 0x66) return c - 0x61 + 10;
  if (c >= 0x41 && c <= 0x46) return c - 0x41 + 10;
  return -1;
}

// querystring.escape: percent-encoding by UTF-8 byte with encodeURIComponent's character set (Node's noEscape table is exactly
// that set). A lone surrogate is a URIError in Node, and encodeURIComponent throws the same error for the same reason.
export function escape(str: string): string {
  return encodeURIComponent(str);
}

// Node's unescapeBuffer(s, decodeSpaces): %XX becomes a byte, "+" a space when decodeSpaces, any other code unit its low byte
export function unescapeBuffer(s: string, decodeSpaces?: boolean): Buffer {
  const n = s.length;
  const bytes: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = s.charCodeAt(i);
    if (c === CHAR_PERCENT && i + 2 < n) {
      const h = hexval(s.charCodeAt(i + 1));
      const l = hexval(s.charCodeAt(i + 2));
      if (h >= 0 && l >= 0) {
        bytes.push(h * 16 + l);
        i += 2;
        continue;
      }
    }
    bytes.push(decodeSpaces && c === 0x2b ? 0x20 : c & 0xff);
  }
  return Buffer.from(bytes);
}

// unescapeBuffer(str, 0).toString(): UTF-8 with replacement
function unescapeBytes(str: string): string {
  const n = str.length;
  const bytes: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = str.charCodeAt(i);
    if (c === CHAR_PERCENT && i + 2 < n) {
      const h = hexval(str.charCodeAt(i + 1));
      const l = hexval(str.charCodeAt(i + 2));
      if (h >= 0 && l >= 0) {
        bytes.push(h * 16 + l);
        i += 2;
        continue;
      }
    }
    bytes.push(c & 0xff);
  }
  return Buffer.from(bytes).toString("utf8");
}

export function unescape(str: string): string {
  try {
    return decodeURIComponent(str);
  } catch {
    return unescapeBytes(str);
  }
}

// What parse() decodes keys and values with when decodeURIComponent throws. It is NOT the same fallback as unescape() above: parse
// works on the string's characters, so a character that is not part of an escape keeps its own value (中 stays 中, a lone surrogate
// stays that surrogate), while each maximal run of %XX is decoded as UTF-8 with U+FFFD for malformed bytes. (Node's parse is native
// and decodes the buffer that way; querystring.unescape's fallback goes through the code units' low bytes instead. Verified against
// Node 24: parse("中=%zz") keeps 中, unescape("é%zz") gives "\ufffd%zz".)
function parseDecode(str: string): string {
  const n = str.length;
  let out = "";
  let i = 0;
  while (i < n) {
    const c = str.charCodeAt(i);
    if (c === CHAR_PERCENT && i + 2 < n && hexval(str.charCodeAt(i + 1)) >= 0 && hexval(str.charCodeAt(i + 2)) >= 0) {
      const bytes: number[] = [];
      while (i + 2 < n && str.charCodeAt(i) === CHAR_PERCENT) {
        const h = hexval(str.charCodeAt(i + 1));
        const l = hexval(str.charCodeAt(i + 2));
        if (h < 0 || l < 0) break;
        bytes.push(h * 16 + l);
        i += 3;
      }
      out += Buffer.from(bytes).toString("utf8");
      continue;
    }
    out += str[i];
    i++;
  }
  return out;
}

// How parse() turns an escaped key or value into text: a custom decodeURIComponent gets the piece as it is, otherwise "+" is a space
// (the one thing parse does that querystring.unescape does not), then decodeURIComponent, then the fallback above.
function decodeWith(str: string, decode: ((str: string) => string) | undefined): string {
  if (decode !== undefined) return decode(str);
  const t = str.indexOf("+") < 0 ? str : str.split("+").join(" ");
  try {
    return decodeURIComponent(t);
  } catch {
    return parseDecode(t);
  }
}

function encodeStr(str: string, encode: ((str: string) => string) | undefined): string {
  return encode === undefined ? escape(str) : encode(str);
}

// stringifyPrimitive: what a non-array value turns into before encoding. Node: strings as they are; finite numbers with String()
// (so 1e21 prints as 1e+21); booleans "true"/"false"; bigints with String(); everything else (null, undefined, objects) "".
function primitive(v: unknown): string {
  const t = typeof v;
  if (t === "string") return v as string;
  if (t === "number") {
    const n = v as number;
    if (!Number.isFinite(n)) return "";
    return String(n);
  }
  if (t === "boolean") return (v as boolean) ? "true" : "false";
  if (t === "bigint") return String(v as bigint);
  return "";
}

// querystring.stringify(obj[, sep[, eq[, options]]]): own enumerable keys in insertion order, one "key=value" per array element.
// obj is taken as a dynamic value: a call site passes any object shape (a dictionary, a struct literal, a Record of unions), which is
// what Node's `Dict<string | number | …>` declaration means, and a compiled program cannot hand a struct literal to a dictionary.
export function stringify(obj?: unknown, sep?: string, eq?: string, options?: StringifyOptions): string {
  const s = sep === undefined || sep === "" ? "&" : sep;
  const e = eq === undefined || eq === "" ? "=" : eq;
  const encode = options === undefined ? undefined : options.encodeURIComponent;
  if (obj === undefined || obj === null || typeof obj !== "object") return "";
  const dict = obj as Record<string, unknown>;
  const keys = Object.keys(dict);
  const fields: string[] = [];
  for (const key of keys) {
    const v = dict[key];
    const k = encodeStr(key, encode);
    if (Array.isArray(v)) {
      const arr = v as unknown[];
      for (const item of arr) {
        fields.push(k + e + encodeStr(primitive(item), encode));
      }
      continue;
    }
    fields.push(k + e + encodeStr(primitive(v), encode));
  }
  return fields.join(s);
}

// querystring.parse(str[, sep[, eq[, options]]]): split on sep, then each piece on the first eq; an empty piece is skipped; a piece
// without eq is a key with the empty string as its value. At most maxKeys pieces are looked at (Node's maxKeys; a value that is not
// a positive integer removes the limit). Values of a repeated key are collected in order into an array.
export function parse(str: string, sep?: string, eq?: string, options?: ParseOptions): ParsedUrlQuery {
  const out: ParsedUrlQuery = __tsn2_null_object();
  if (typeof str !== "string" || str.length === 0) return out;
  const s = sep === undefined || sep === "" ? "&" : sep;
  const e = eq === undefined || eq === "" ? "=" : eq;
  let maxKeys = 1000;
  const decode = options === undefined ? undefined : options.decodeURIComponent;
  if (options !== undefined && typeof options.maxKeys === "number") {
    // Node: only a positive integer bounds the number of pairs; 0, a negative or a fractional value means "no limit".
    const k = options.maxKeys;
    maxKeys = Number.isInteger(k) && k > 0 ? k : 0;
  }
  let pieces = 0;
  let start = 0;
  while (start <= str.length) {
    let end = str.indexOf(s, start);
    if (end < 0) end = str.length;
    // the limit counts separator-delimited pieces, empty ones included (Node's loop decrements its budget per piece)
    if (maxKeys > 0 && pieces >= maxKeys) break;
    pieces++;
    const piece = str.slice(start, end);
    if (piece.length > 0) {
      const at = piece.indexOf(e);
      if (at < 0) {
        addPair(out, decodeWith(piece, decode), "");
      } else {
        const key = decodeWith(piece.slice(0, at), decode);
        const value = decodeWith(piece.slice(at + e.length), decode);
        addPair(out, key, value);
      }
    }
    if (end >= str.length) break;
    start = end + s.length;
  }
  return out;
}

// A repeated key: the first value is a string, the second turns it into an array and later ones are appended (Node does the same,
// so the order of the values is the order they appeared in).
function addPair(out: ParsedUrlQuery, key: string, value: string): void {
  const old = out[key];
  if (old === undefined) {
    out[key] = value;
    return;
  }
  if (Array.isArray(old)) {
    old.push(value);
    return;
  }
  out[key] = [old, value];
}

export const encode = stringify;
export const decode = parse;
export default { unescapeBuffer, unescape, escape, stringify, encode, parse, decode };
