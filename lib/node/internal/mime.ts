// node:util's MIMEType / MIMEParams (Node's lib/internal/mime.js, v24): the WHATWG "MIME type" API
// (https://bmeck.github.io/node-proposal-mime-api/). Ported function by function from Node, which in turn ports Deno's
// mime/multipart-style parser: type and subtype are HTTP tokens (lowercased ASCII-only), parameters are parsed lazily and
// written back with quoting when their value is not a token.
//
// The per-instance state of MIMEParams (its parameter map, and the raw parameter string not parsed yet) lives in a WeakMap:
// Node keeps it in private fields, which no one can see from the outside, and a WeakMap keeps the instance's own
// properties empty in the same way.
import { codedTypeError } from "./errors.ts";

const NOT_HTTP_TOKEN_CODE_POINT = /[^!#$%&'*+\-.^_`|~A-Za-z0-9]/;
const NOT_HTTP_QUOTED_STRING_CODE_POINT = /[^\t\u0020-~\u0080-\u00FF]/;

const END_BEGINNING_WHITESPACE = /[^\r\n\t ]|$/;
const START_ENDING_WHITESPACE = /[\r\n\t ]*$/;

const EQUALS_SEMICOLON_OR_END = /[;=]|$/;
const QUOTED_VALUE_PATTERN = /^(?:([\\]$)|[\\][\s\S]|[^"])*(?:(")|$)/u;

// ERR_INVALID_MIME_SYNTAX (internal/errors.js): `at <index>` only when the search found the offending code point
function invalidMimeSyntax(production: string, str: string, invalidIndex: number): TypeError {
  const msg = invalidIndex !== -1 ? " at " + String(invalidIndex) : "";
  return codedTypeError("ERR_INVALID_MIME_SYNTAX", 'The MIME syntax for a ' + production + ' in "' + str + '" is invalid' + msg);
}

// Lowercases ASCII only (Node's toASCIILower; a non-ASCII code point is kept as written)
function toASCIILower(str: string): string {
  if (!/[^\x00-\x7f]/.test(str)) return str.toLowerCase();
  let result = "";
  for (let i = 0; i < str.length; i++) {
    const ch = str.charAt(i);
    result += ch >= "A" && ch <= "Z" ? ch.toLowerCase() : ch;
  }
  return result;
}

// The type and subtype in front of the parameters: [type, subtype, where the parameters start], or null when noThrow.
function parseTypeAndSubtype(str: string, noThrow: boolean): [string, string, number] | null {
  // Skip only HTTP whitespace from the start
  let position = str.search(END_BEGINNING_WHITESPACE);
  // read until '/'
  const typeEnd = position === -1 ? -1 : str.indexOf("/", position);
  const trimmedType = typeEnd === -1 ? str.slice(position) : str.slice(position, typeEnd);
  const invalidTypeIndex = trimmedType.search(NOT_HTTP_TOKEN_CODE_POINT);
  if (trimmedType === "" || invalidTypeIndex !== -1 || typeEnd === -1) {
    if (noThrow) return null;
    throw invalidMimeSyntax("type", str, invalidTypeIndex);
  }
  // skip type and '/'
  position = typeEnd + 1;
  const type = toASCIILower(trimmedType);
  // read until ';'
  const subtypeEnd = str.indexOf(";", position);
  const rawSubtype = subtypeEnd === -1 ? str.slice(position) : str.slice(position, subtypeEnd);
  position += rawSubtype.length;
  if (subtypeEnd !== -1) position += 1; // skip ';'
  const trimmedSubtype = rawSubtype.slice(0, rawSubtype.search(START_ENDING_WHITESPACE));
  const invalidSubtypeIndex = trimmedSubtype.search(NOT_HTTP_TOKEN_CODE_POINT);
  if (trimmedSubtype === "" || invalidSubtypeIndex !== -1) {
    if (noThrow) return null;
    throw invalidMimeSyntax("subtype", str, invalidSubtypeIndex);
  }
  return [type, toASCIILower(trimmedSubtype), position];
}

function removeBackslashes(str: string): string {
  let ret = "";
  // We stop at str.length - 1 because we want to look ahead one character.
  let i = 0;
  for (; i < str.length - 1; i++) {
    const c = str.charAt(i);
    if (c === "\\") {
      i++;
      ret += str.charAt(i);
    } else {
      ret += c;
    }
  }
  // We add the last character if we didn't skip to it.
  if (i === str.length - 1) ret += str.charAt(i);
  return ret;
}

function escapeQuoteOrSolidus(str: string): string {
  let result = "";
  for (let i = 0; i < str.length; i++) {
    const ch = str.charAt(i);
    result += ch === '"' || ch === "\\" ? "\\" + ch : ch;
  }
  return result;
}

// How a parameter value is written back: empty as "", a token as it is, anything else quoted with '\' escapes
function encodeValue(value: string): string {
  if (value.length === 0) return '""';
  const needsQuote = value.search(NOT_HTTP_TOKEN_CODE_POINT) !== -1;
  if (!needsQuote) return value;
  return '"' + escapeQuoteOrSolidus(value) + '"';
}

interface ParamsState {
  data: Map<string, string>;
  // The raw parameter string is parsed on first use (Node's #processed / #string)
  processed: boolean;
  raw: string | null;
}

const paramsState = new WeakMap<object, ParamsState>();

function stateOf(params: object): ParamsState {
  const s = paramsState.get(params);
  if (s === undefined) throw new TypeError("Illegal invocation");
  return s;
}

// A MIMEParams whose parameter string is not parsed yet (Node's MIMEParams.instantiateMimeParams)
function instantiateParams(raw: string): MIMEParams {
  const params = new MIMEParams();
  paramsState.set(params, { data: new Map<string, string>(), processed: false, raw: raw });
  return params;
}

// The lazy parse of Node's #parse: it never throws, invalid pairs are ignored, a repeated parameter keeps its first value.
function parseParams(s: ParamsState): void {
  if (s.processed) return;
  const paramsMap = s.data;
  const str: string = s.raw === null ? "" : s.raw;
  let position = 0;
  const endOfSource = str.slice(position).search(START_ENDING_WHITESPACE) + position;
  while (position < endOfSource) {
    // Skip any whitespace before the parameter
    position += str.slice(position).search(END_BEGINNING_WHITESPACE);
    // Read until ';' or '='
    const afterParameterName = str.slice(position).search(EQUALS_SEMICOLON_OR_END) + position;
    const parameterString = toASCIILower(str.slice(position, afterParameterName));
    position = afterParameterName;
    // If we found a terminating character
    if (position < endOfSource) {
      const ch = str.charAt(position);
      // Skip the terminating character
      position += 1;
      // Ignore parameters without values
      if (ch === ";") continue;
    }
    // If we are at the end of the string, it cannot have a value
    if (position >= endOfSource) break;
    const ch = str.charAt(position);
    let parameterValue = "";
    if (ch === '"') {
      // Handle the quoted-string form of values: skip '"', then find the matching closing '"' or the end of the string
      // ($1 sees whether we stopped on an unmatched '\', $2 whether on a matching '"', so the last char is skipped)
      position += 1;
      const insideMatch = QUOTED_VALUE_PATTERN.exec(str.slice(position)) as RegExpExecArray;
      position += insideMatch[0].length;
      const inside = insideMatch[1] || insideMatch[2] ? insideMatch[0].slice(0, -1) : insideMatch[0];
      // Unescape '\' quoted characters
      parameterValue = removeBackslashes(inside);
      // If we did have an unmatched '\', add it back to the end
      if (insideMatch[1]) parameterValue += "\\";
    } else {
      // Handle the normal parameter value form
      const valueEnd = str.indexOf(";", position);
      const rawValue = valueEnd === -1 ? str.slice(position) : str.slice(position, valueEnd);
      position += rawValue.length;
      const trimmedValue = rawValue.slice(0, rawValue.search(START_ENDING_WHITESPACE));
      // Ignore parameters without values
      if (trimmedValue === "") continue;
      parameterValue = trimmedValue;
    }
    if (parameterString !== "" && parameterString.search(NOT_HTTP_TOKEN_CODE_POINT) === -1 &&
      parameterValue.search(NOT_HTTP_QUOTED_STRING_CODE_POINT) === -1 && !paramsMap.has(parameterString)) {
      paramsMap.set(parameterString, parameterValue);
    }
    position++;
  }
  s.data = paramsMap;
  s.processed = true;
}

export class MIMEParams {
  constructor() {
    paramsState.set(this, { data: new Map<string, string>(), processed: true, raw: null });
  }

  delete(name: string): void {
    const s = stateOf(this);
    parseParams(s);
    s.data.delete(toASCIILower(`${name as unknown as string}`));
  }

  get(name: string): string | null {
    const s = stateOf(this);
    parseParams(s);
    const n = toASCIILower(`${name as unknown as string}`);
    if (s.data.has(n)) return s.data.get(n) as string;
    return null;
  }

  has(name: string): boolean {
    const s = stateOf(this);
    parseParams(s);
    return s.data.has(toASCIILower(`${name as unknown as string}`));
  }

  set(name: string, value: string): void {
    const s = stateOf(this);
    parseParams(s);
    const n = toASCIILower(`${name as unknown as string}`);
    const v = `${value as unknown as string}`;
    const invalidNameIndex = n.search(NOT_HTTP_TOKEN_CODE_POINT);
    if (n.length === 0 || invalidNameIndex !== -1) throw invalidMimeSyntax("parameter name", n, invalidNameIndex);
    const invalidValueIndex = v.search(NOT_HTTP_QUOTED_STRING_CODE_POINT);
    if (invalidValueIndex !== -1) throw invalidMimeSyntax("parameter value", v, invalidValueIndex);
    s.data.set(n, v);
  }

  entries(): IterableIterator<[string, string]> {
    const s = stateOf(this);
    parseParams(s);
    return s.data.entries();
  }

  keys(): IterableIterator<string> {
    const s = stateOf(this);
    parseParams(s);
    return s.data.keys();
  }

  values(): IterableIterator<string> {
    const s = stateOf(this);
    parseParams(s);
    return s.data.values();
  }

  toString(): string {
    const s = stateOf(this);
    parseParams(s);
    let ret = "";
    for (const [key, value] of s.data) {
      const encoded = encodeValue(value);
      // Ensure they are separated
      if (ret.length > 0) ret += ";";
      ret += key + "=" + encoded;
    }
    return ret;
  }

}

// Node: MIMEParams.prototype[Symbol.iterator] and .toJSON are the entries / toString functions themselves
(MIMEParams.prototype as any)[Symbol.iterator] = MIMEParams.prototype.entries;
(MIMEParams.prototype as any).toJSON = MIMEParams.prototype.toString;

export class MIMEType {
  #type: string = "";
  #subtype: string = "";
  #parameters: MIMEParams = new MIMEParams();

  constructor(string: unknown) {
    const text = `${string}`;
    const data = parseTypeAndSubtype(text, false);
    if (data !== null) {
      this.#type = data[0];
      this.#subtype = data[1];
      this.#parameters = instantiateParams(text.slice(data[2]));
    }
  }

  // Like the constructor, but returns null instead of throwing on invalid input.
  static parse(string: unknown): MIMEType | null {
    const text = `${string}`;
    const data = parseTypeAndSubtype(text, true);
    if (data === null) return null;
    return new MIMEType(text);
  }

  get type(): string {
    return this.#type;
  }

  set type(value: string) {
    const v = `${value as unknown as string}`;
    const invalidTypeIndex = v.search(NOT_HTTP_TOKEN_CODE_POINT);
    if (v.length === 0 || invalidTypeIndex !== -1) throw invalidMimeSyntax("type", v, invalidTypeIndex);
    this.#type = toASCIILower(v);
  }

  get subtype(): string {
    return this.#subtype;
  }

  set subtype(value: string) {
    const v = `${value as unknown as string}`;
    const invalidSubtypeIndex = v.search(NOT_HTTP_TOKEN_CODE_POINT);
    if (v.length === 0 || invalidSubtypeIndex !== -1) throw invalidMimeSyntax("subtype", v, invalidSubtypeIndex);
    this.#subtype = toASCIILower(v);
  }

  get essence(): string {
    return this.#type + "/" + this.#subtype;
  }

  get params(): MIMEParams {
    return this.#parameters;
  }

  toString(): string {
    let ret = this.#type + "/" + this.#subtype;
    const paramStr = this.#parameters.toString();
    if (paramStr.length > 0) ret += ";" + paramStr;
    return ret;
  }

}

// Node: MIMEType.prototype.toJSON is MIMEType.prototype.toString
(MIMEType.prototype as any).toJSON = MIMEType.prototype.toString;
