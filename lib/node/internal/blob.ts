// Blob, File (Node 24's lib/internal/blob.js / file.js) and FormData (undici), in memory. Ported from v1's
// lib/classes/blob.ts, with Node's argument checks and messages. State lives in WeakMaps (no own properties).
// Differences from Node: console.log prints `Blob {}` / `File {}` / `FormData {}` (v2's inspect has no custom-inspect
// hook; Node prints the size / type / name fields).
import { Uint8Array, ArrayBuffer, TextEncoder, TextDecoder } from "./bytes.ts";
import { codedTypeError, invalidArgType, invalidArgValue } from "./errors.ts";
import { defineGlobal } from "./globals.ts";
declare function __tsn2_is_ab(v: unknown): boolean;
declare function __tsn2_unsupported(what: string): never;

// Blob.prototype.stream makes a web stream: internal/blob_stream.ts registers the maker (it imports the web streams, 245
// functions); it is loaded when a source file names `stream` (src/nodelib.rs ON_DEMAND) and by the modules that have web
// streams anyway (fetch, stream/web), so a program with Blobs and no streams does not compile them (REPORT-v2size §2).
let streamOf: ((parts: Uint8Array[]) => unknown) | undefined = undefined;
export function __setBlobStream(f: (parts: Uint8Array[]) => unknown): void {
  streamOf = f;
}
declare function __tsn2_is_view(v: unknown): boolean;

const blobBytes = new WeakMap<object, Uint8Array>();
const blobType = new WeakMap<object, string>();
interface FileInfo { name: string; lastModified: number }
const fileInfo = new WeakMap<object, FileInfo>();

function normType(t: unknown): string {
  if (t === undefined) return "";
  const s = String(t);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c > 0x7e) return "";
  }
  return s.toLowerCase();
}
function viewBytes(v: unknown): Uint8Array {
  if (__tsn2_is_ab(v)) return new Uint8Array((v as ArrayBuffer).slice(0));
  const t = v as Uint8Array;
  return new Uint8Array(t.buffer, t.byteOffset, t.byteLength).slice();
}
export function concatBytes(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}
function isIterable(v: unknown): boolean {
  return v !== null && typeof v === "object" && typeof (v as any)[Symbol.iterator] === "function";
}
// the bytes of each part (Blob.stream() gives one chunk per part, as Node's data sources)
function partsList(sources: unknown, endings: string): Uint8Array[] {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  for (const p of sources as Iterable<unknown>) {
    if (typeof p === "string") chunks.push(enc.encode(endings === "native" ? p.replace(/\r?\n/g, "\n") : p));
    else if (__tsn2_is_ab(p) || __tsn2_is_view(p)) chunks.push(viewBytes(p));
    else if (isBlob(p)) chunks.push(blobBytes.get(p as object) as Uint8Array);
    else chunks.push(enc.encode(String(p)));
  }
  return chunks;
}
const blobParts = new WeakMap<object, Uint8Array[]>();
export function isBlob(v: unknown): boolean {
  return typeof v === "object" && v !== null && blobBytes.has(v);
}
export function blobData(b: Blob): Uint8Array {
  return blobBytes.get(b) as Uint8Array;
}
// a Blob over bytes (not copied) with a type, for Response.blob() and the FormData parser
export function makeBlob(bytes: Uint8Array, type: string): Blob {
  const b = new Blob();
  blobBytes.set(b, bytes);
  blobType.set(b, type);
  return b;
}
export function makeFile(bytes: Uint8Array, name: string, type: string, lastModified: number): File {
  const f = new File([], name, { type, lastModified });
  blobBytes.set(f, bytes);
  return f;
}
function checkOptions(options: unknown): { type: string; endings: string } {
  if (options === undefined || options === null) return { type: "", endings: "transparent" };
  if (typeof options !== "object" && typeof options !== "function") throw invalidArgType("options", "object", options);
  const o = options as any;
  let endings = "transparent";
  if (o.endings !== undefined) {
    endings = String(o.endings);
    if (endings !== "transparent" && endings !== "native") throw invalidArgValue("options.endings", o.endings);
  }
  return { type: normType(o.type), endings };
}
function relIndex(i: unknown, size: number, dflt: number): number {
  if (i === undefined) return dflt;
  const n = Math.trunc(Number(i)) || 0;
  if (n < 0) return Math.max(size + n, 0);
  return Math.min(n, size);
}

export class Blob {
  constructor(sources?: unknown, options?: unknown) {
    if (sources !== undefined && (sources === null || typeof (sources as any)[Symbol.iterator] !== "function" || typeof sources === "string")) {
      throw codedTypeError("ERR_INVALID_ARG_TYPE", "Value cannot be converted to sequence.");
    }
    const o = checkOptions(options);
    const parts = sources === undefined ? [] : partsList(sources, o.endings);
    blobParts.set(this, parts);
    blobBytes.set(this, parts.length === 1 ? parts[0].slice() : concatBytes(parts));
    blobType.set(this, o.type);
  }
  get size(): number {
    return blobData(this).length;
  }
  get type(): string {
    return blobType.get(this) as string;
  }
  slice(start?: number, end?: number, contentType?: string): Blob {
    const bytes = blobData(this);
    const s = relIndex(start, bytes.length, 0);
    const e = relIndex(end, bytes.length, bytes.length);
    return makeBlob(e > s ? bytes.slice(s, e) : new Uint8Array(0), normType(contentType));
  }
  text(): Promise<string> {
    if (!isBlob(this)) return Promise.reject(invalidArgType("this", "Blob", this));
    return Promise.resolve(new TextDecoder().decode(blobData(this)));
  }
  arrayBuffer(): Promise<ArrayBuffer> {
    if (!isBlob(this)) return Promise.reject(invalidArgType("this", "Blob", this));
    return Promise.resolve(blobData(this).slice().buffer as ArrayBuffer);
  }
  bytes(): Promise<Uint8Array> {
    if (!isBlob(this)) return Promise.reject(invalidArgType("this", "Blob", this));
    return Promise.resolve(blobData(this).slice());
  }
  stream(): unknown {
    const p = blobParts.get(this);
    const parts = p === undefined ? [blobData(this)] : p;
    if (streamOf === undefined) return __tsn2_unsupported("Blob.prototype.stream reached without the name stream in the program");
    return streamOf(parts);
  }
}
Object.defineProperty(Blob.prototype, Symbol.toStringTag, { value: "Blob", configurable: true });

export class File extends Blob {
  constructor(fileBits?: unknown, fileName?: unknown, options?: unknown) {
    if (arguments.length < 2) throw codedTypeError("ERR_MISSING_ARGS", 'The "fileBits" and "fileName" arguments must be specified');
    super(fileBits, options);
    let lm = Date.now();
    if (options !== undefined && options !== null && (options as any).lastModified !== undefined) {
      lm = Number((options as any).lastModified);
      lm = lm !== lm ? 0 : Math.trunc(lm);
    }
    fileInfo.set(this, { name: String(fileName), lastModified: lm });
  }
  get name(): string {
    return (fileInfo.get(this) as FileInfo).name;
  }
  get lastModified(): number {
    return (fileInfo.get(this) as FileInfo).lastModified;
  }
}
Object.defineProperty(File.prototype, Symbol.toStringTag, { value: "File", configurable: true });

// ---- FormData ----
type Entry = string | File;
interface FDState { names: string[]; values: Entry[] }
const fdStates = new WeakMap<object, FDState>();
function fd(f: unknown): FDState {
  const s = typeof f === "object" && f !== null ? fdStates.get(f) : undefined;
  if (s === undefined) throw new TypeError("Illegal invocation");
  return s;
}
function argCount(where: string, n: number, need: number): void {
  if (n < need) throw new TypeError(`${where}: ${need} argument${need === 1 ? "" : "s"} required, but${n > 0 ? " only" : ""} ${n} found.`);
}
// a lone surrogate becomes U+FFFD (webidl USVString)
function usv(v: unknown): string {
  return String(v).toWellFormed();
}
function toEntry(where: string, value: unknown, filename: unknown, nargs: number): Entry {
  if (!isBlob(value)) {
    if (nargs > 2) throw new TypeError(`FormData.${where}: Expected value ("${typeof value === "string" ? `"${value}"` : String(value)}") to be an instance of Blob.`);
    return usv(value);
  }
  const b = value as Blob;
  const isFile = fileInfo.has(b);
  const name = filename !== undefined ? usv(filename) : isFile ? (b as File).name : "blob";
  if (isFile && filename === undefined) return b as File;
  return makeFile(blobData(b), name, b.type, isFile ? (b as File).lastModified : Date.now());
}

export class FormData {
  constructor(form?: unknown) {
    if (form !== undefined) throw new TypeError("FormData constructor: Argument 1 could not be converted to: undefined.");
    fdStates.set(this, { names: [], values: [] });
  }
  append(name: unknown, value: unknown, filename?: unknown): void {
    const s = fd(this);
    argCount("FormData.append", arguments.length, 2);
    const v = toEntry("append", value, filename, arguments.length);
    s.names.push(usv(name));
    s.values.push(v);
  }
  delete(name: unknown): void {
    const s = fd(this);
    argCount("FormData.delete", arguments.length, 1);
    const n = usv(name);
    for (let i = s.names.length - 1; i >= 0; i--) {
      if (s.names[i] === n) {
        s.names.splice(i, 1);
        s.values.splice(i, 1);
      }
    }
  }
  get(name: unknown): Entry | null {
    const s = fd(this);
    argCount("FormData.get", arguments.length, 1);
    const i = s.names.indexOf(usv(name));
    return i < 0 ? null : s.values[i];
  }
  getAll(name: unknown): Entry[] {
    const s = fd(this);
    argCount("FormData.getAll", arguments.length, 1);
    const n = usv(name);
    const out: Entry[] = [];
    for (let i = 0; i < s.names.length; i++) if (s.names[i] === n) out.push(s.values[i]);
    return out;
  }
  has(name: unknown): boolean {
    const s = fd(this);
    argCount("FormData.has", arguments.length, 1);
    return s.names.indexOf(usv(name)) >= 0;
  }
  set(name: unknown, value: unknown, filename?: unknown): void {
    const s = fd(this);
    argCount("FormData.set", arguments.length, 2);
    const n = usv(name);
    const v = toEntry("set", value, filename, arguments.length);
    const i = s.names.indexOf(n);
    if (i < 0) {
      s.names.push(n);
      s.values.push(v);
      return;
    }
    s.values[i] = v;
    for (let j = s.names.length - 1; j > i; j--) {
      if (s.names[j] === n) {
        s.names.splice(j, 1);
        s.values.splice(j, 1);
      }
    }
  }
  forEach(callback: (value: Entry, key: string, parent: FormData) => void, thisArg?: unknown): void {
    const s = fd(this);
    if (typeof callback !== "function") throw new TypeError("FormData.forEach: Expected callback to be a function.");
    for (let i = 0; i < s.names.length; i++) callback.call(thisArg, s.values[i], s.names[i], this);
  }
  keys(): IterableIterator<string> {
    return fdIter(fd(this), 0) as IterableIterator<string>;
  }
  values(): IterableIterator<Entry> {
    return fdIter(fd(this), 1) as IterableIterator<Entry>;
  }
  entries(): IterableIterator<[string, Entry]> {
    return fdIter(fd(this), 2) as IterableIterator<[string, Entry]>;
  }
  [Symbol.iterator](): IterableIterator<[string, Entry]> {
    return fdIter(fd(this), 2) as IterableIterator<[string, Entry]>;
  }
}
Object.defineProperty(FormData.prototype, Symbol.toStringTag, { value: "FormData", configurable: true });
function* fdIter(s: FDState, what: number): IterableIterator<unknown> {
  for (let i = 0; i < s.names.length; i++) {
    if (what === 0) yield s.names[i];
    else if (what === 1) yield s.values[i];
    else yield [s.names[i], s.values[i]];
  }
}
export function formEntries(f: FormData): [string, Entry][] {
  const s = fd(f);
  const out: [string, Entry][] = [];
  for (let i = 0; i < s.names.length; i++) out.push([s.names[i], s.values[i]]);
  return out;
}
export function isFormData(v: unknown): boolean {
  return typeof v === "object" && v !== null && fdStates.has(v);
}

// undici's multipart/form-data encoding of a FormData body: [bytes, content-type]
export function encodeMultipart(f: FormData): [Uint8Array, string] {
  const boundary = `----formdata-undici-0${String(Math.floor(Math.random() * 1e11)).padStart(11, "0")}`;
  const prefix = `--${boundary}\r\nContent-Disposition: form-data`;
  const esc = (s: string): string => s.replace(/\n/g, "%0A").replace(/\r/g, "%0D").replace(/"/g, "%22");
  const nl = (s: string): string => s.replace(/\r?\n|\r/g, "\r\n");
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  for (const [name, value] of formEntries(f)) {
    if (typeof value === "string") {
      chunks.push(enc.encode(prefix + `; name="${esc(nl(name))}"` + `\r\n\r\n${nl(value)}\r\n`));
    } else {
      chunks.push(enc.encode(`${prefix}; name="${esc(nl(name))}"` + (value.name ? `; filename="${esc(value.name)}"` : "") + "\r\n" +
        `Content-Type: ${value.type || "application/octet-stream"}\r\n\r\n`));
      chunks.push(blobData(value));
      chunks.push(enc.encode("\r\n"));
    }
  }
  chunks.push(enc.encode(`--${boundary}--\r\n`));
  return [concatBytes(chunks), `multipart/form-data; boundary=${boundary}`];
}

// ---- parsing a body as FormData (Response / Request formData()) ----
export function formFromUrlencoded(text: string): FormData {
  const f = new FormData();
  for (const piece of text.split("&")) {
    if (piece === "") continue;
    const eq = piece.indexOf("=");
    const k = eq < 0 ? piece : piece.slice(0, eq);
    const v = eq < 0 ? "" : piece.slice(eq + 1);
    f.append(decodeForm(k), decodeForm(v));
  }
  return f;
}
function decodeForm(s: string): string {
  const t = s.split("+").join(" ");
  try {
    return decodeURIComponent(t);
  } catch {
    return t;
  }
}
function latin1Bytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}
export function formFromMultipart(bytes: Uint8Array, boundary: string): FormData {
  const f = new FormData();
  let text = "";
  for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
  const delim = "--" + boundary;
  let at = text.indexOf(delim);
  if (at < 0) throw new TypeError("Failed to parse body as FormData.");
  for (;;) {
    at += delim.length;
    if (text.startsWith("--", at)) break;
    if (text.startsWith("\r\n", at)) at += 2;
    const headEnd = text.indexOf("\r\n\r\n", at);
    if (headEnd < 0) throw new TypeError("Failed to parse body as FormData.");
    const head = text.slice(at, headEnd);
    const next = text.indexOf("\r\n" + delim, headEnd + 4);
    if (next < 0) throw new TypeError("Failed to parse body as FormData.");
    let name = "";
    let filename: string | undefined = undefined;
    let ctype = "";
    for (const line of head.split("\r\n")) {
      const colon = line.indexOf(":");
      if (colon < 0) continue;
      const hn = line.slice(0, colon).trim().toLowerCase();
      const hv = line.slice(colon + 1).trim();
      if (hn === "content-disposition") {
        const m = /;\s*name="([^"]*)"/.exec(hv);
        if (m !== null) name = m[1];
        const fm = /;\s*filename="([^"]*)"/.exec(hv);
        if (fm !== null) filename = fm[1];
      } else if (hn === "content-type") ctype = hv;
    }
    const part = bytes.slice(headEnd + 4, next);
    const dec = new TextDecoder();
    const utf8Name = dec.decode(latin1Bytes(name));
    if (filename === undefined) f.append(utf8Name, dec.decode(part));
    else f.append(utf8Name, makeFile(part, dec.decode(latin1Bytes(filename)), ctype, Date.now()));
    at = next + 2;
  }
  return f;
}

for (const [k, v] of [["Blob", Blob], ["File", File], ["FormData", FormData]] as [string, unknown][]) defineGlobal(k, v);
