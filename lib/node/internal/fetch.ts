// The fetch family's globals (undici in Node 24): Headers, Request, Response, fetch. Ported from v1's lib/classes/fetch.ts.
// Headers (WHATWG Fetch): names are lowercased HTTP tokens, values byte strings with surrounding whitespace stripped;
// iteration is sorted by name with same-name values joined by ", " except set-cookie; iterators read the current sorted
// list at each step, as undici's do.
// Bodies are web streams (internal/webstreams.ts); an in-memory body makes its stream only when `.body` is read.
// The network is behind one function, the transport (setTransport): internal/fetch_net.ts installs v1's Rust client
// (loaded only by programs naming fetch, src/nodelib.rs ON_DEMAND); a later node:http/https one can replace it.
import { Uint8Array, ArrayBuffer, TextEncoder, TextDecoder } from "./bytes.ts";
import {
  isReadableStream, createReadableStream, controllerEnqueue, controllerClose, streamIsDisturbed, streamIsLocked, streamCancel,
  readAllChunks,
} from "./webstreams.ts";
import { blobStreamInstalled } from "./blob_stream.ts";
import { Blob, isBlob, blobData, makeBlob, isFormData, encodeMultipart, formFromUrlencoded, formFromMultipart, concatBytes } from "./blob.ts";
import { URL, URLSearchParams } from "./url.ts";
import { defineGlobal } from "./globals.ts";
import { AbortSignal, AbortController } from "./event_target.ts";
blobStreamInstalled();   // Blob.prototype.stream works wherever web streams are loaded (internal/blob_stream.ts)
declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_is_ab(v: unknown): boolean;
declare function __tsn2_is_view(v: unknown): boolean;

function isTokenChar(c: number): boolean {
  if (c >= 48 && c <= 57) return true;
  if (c >= 65 && c <= 90) return true;
  if (c >= 97 && c <= 122) return true;
  // ! # $ % & ' * + - . ^ _ ` | ~
  return c === 33 || (c >= 35 && c <= 39) || c === 42 || c === 43 || c === 45 || c === 46 || c === 94 || c === 95 || c === 96 || c === 124 || c === 126;
}
function isToken(s: string): boolean {
  if (s.length === 0) return false;
  for (let i = 0; i < s.length; i++) if (!isTokenChar(s.charCodeAt(i))) return false;
  return true;
}
// webidl ByteString conversion
function byteString(v: unknown): string {
  const s = String(v);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c > 255) {
      throw new TypeError(`Cannot convert argument to a ByteString because the character at index ${i} has a value of ${c} which is greater than 255.`);
    }
  }
  return s;
}
function isWs(c: number): boolean {
  return c === 32 || c === 9 || c === 10 || c === 13;
}
function normalizeValue(v: string): string {
  let a = 0;
  let b = v.length;
  while (a < b && isWs(v.charCodeAt(a))) a++;
  while (b > a && isWs(v.charCodeAt(b - 1))) b--;
  return v.slice(a, b);
}
function isValidValue(v: string): boolean {
  for (let i = 0; i < v.length; i++) {
    const c = v.charCodeAt(i);
    if (c === 0 || c === 10 || c === 13) return false;
  }
  return true;
}
function checkName(where: string, name: unknown): string {
  const s = byteString(name);
  if (!isToken(s)) throw new TypeError(`${where}: "${s}" is an invalid header name.`);
  return s.toLowerCase();
}
function checkValue(where: string, value: unknown): string {
  const v = normalizeValue(byteString(value));
  if (!isValidValue(v)) throw new TypeError(`${where}: "${v}" is an invalid header value.`);
  return v;
}
function argCount(where: string, n: number, need: number): void {
  if (n < need) throw new TypeError(`${where}: ${need} argument${need === 1 ? "" : "s"} required, but only ${n} present.`);
}

export class Headers {
  #names: string[] = [];
  #values: string[] = [];

  constructor(init?: unknown) {
    if (init === undefined) return;
    if (init === null || (typeof init !== "object" && typeof init !== "function")) {
      throw new TypeError("Headers constructor: Expected init to be an object.");
    }
    if (init instanceof Headers) {
      const flat = init.__flat();
      for (let i = 0; i < flat.length; i += 2) {
        this.#names.push(flat[i]);
        this.#values.push(flat[i + 1]);
      }
      return;
    }
    if (Array.isArray(init)) {
      for (const pair of init as unknown[]) {
        if (!Array.isArray(pair)) throw new TypeError("Headers constructor: Expected init[0] to be an iterable.");
        if (pair.length !== 2) throw new TypeError(`Headers constructor: expected name/value pair to be length 2, found ${pair.length}.`);
        this.append(pair[0], pair[1]);
      }
      return;
    }
    const rec = init as Record<string, unknown>;
    for (const k of Object.keys(rec)) this.append(k, rec[k]);
  }

  append(name: unknown, value: unknown): void {
    argCount("Headers.append", arguments.length, 2);
    const n = checkName("Headers.append", name);
    const v = checkValue("Headers.append", value);
    this.#names.push(n);
    this.#values.push(v);
  }

  delete(name: unknown): void {
    argCount("Headers.delete", arguments.length, 1);
    const n = checkName("Headers.delete", name);
    for (let i = this.#names.length - 1; i >= 0; i--) {
      if (this.#names[i] === n) {
        this.#names.splice(i, 1);
        this.#values.splice(i, 1);
      }
    }
  }

  get(name: unknown): string | null {
    argCount("Headers.get", arguments.length, 1);
    const n = checkName("Headers.get", name);
    let out = "";
    let found = false;
    for (let i = 0; i < this.#names.length; i++) {
      if (this.#names[i] === n) {
        out = found ? out + ", " + this.#values[i] : this.#values[i];
        found = true;
      }
    }
    return found ? out : null;
  }

  getSetCookie(): string[] {
    const out: string[] = [];
    for (let i = 0; i < this.#names.length; i++) if (this.#names[i] === "set-cookie") out.push(this.#values[i]);
    return out;
  }

  has(name: unknown): boolean {
    argCount("Headers.has", arguments.length, 1);
    return this.#names.indexOf(checkName("Headers.has", name)) >= 0;
  }

  // the first entry of the name takes the value, the others go; appended when absent
  set(name: unknown, value: unknown): void {
    argCount("Headers.set", arguments.length, 2);
    const n = checkName("Headers.set", name);
    const v = checkValue("Headers.set", value);
    let done = false;
    for (let i = 0; i < this.#names.length; i++) {
      if (this.#names[i] !== n) continue;
      if (!done) {
        this.#values[i] = v;
        done = true;
      } else {
        this.#names.splice(i, 1);
        this.#values.splice(i, 1);
        i--;
      }
    }
    if (!done) {
      this.#names.push(n);
      this.#values.push(v);
    }
  }

  forEach(callback: (value: string, key: string, parent: Headers) => void, thisArg?: unknown): void {
    if (typeof callback !== "function") {
      throw new TypeError("Headers.forEach: Expected callback to be a function.");
    }
    const flat = this.__sorted();
    for (let i = 0; i < flat.length; i += 2) callback.call(thisArg, flat[i + 1], flat[i], this);
  }

  keys(): IterableIterator<string> {
    return headerStrings(this, 0);
  }
  values(): IterableIterator<string> {
    return headerStrings(this, 1);
  }
  entries(): IterableIterator<[string, string]> {
    return headerPairs(this);
  }
  [Symbol.iterator](): IterableIterator<[string, string]> {
    return headerPairs(this);
  }

  // [name, value, ...] as iteration sees them: sorted by name, same-name values joined (set-cookie: one entry each)
  __sorted(): string[] {
    const uniq: string[] = [];
    for (const n of this.#names) if (uniq.indexOf(n) < 0) uniq.push(n);
    uniq.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const out: string[] = [];
    for (const n of uniq) {
      if (n === "set-cookie") {
        for (let i = 0; i < this.#names.length; i++) {
          if (this.#names[i] === n) out.push(n, this.#values[i]);
        }
      } else {
        let v = "";
        let found = false;
        for (let i = 0; i < this.#names.length; i++) {
          if (this.#names[i] === n) {
            v = found ? v + ", " + this.#values[i] : this.#values[i];
            found = true;
          }
        }
        out.push(n, v);
      }
    }
    return out;
  }
  // [name, value, ...] in insertion order
  __flat(): string[] {
    const out: string[] = [];
    for (let i = 0; i < this.#names.length; i++) out.push(this.#names[i], this.#values[i]);
    return out;
  }
}

// as undici: a data property of the prototype
Object.defineProperty(Headers.prototype, Symbol.toStringTag, { value: "Headers", configurable: true });

function* headerStrings(h: Headers, at: number): IterableIterator<string> {
  for (let i = at; ; i += 2) {
    const flat = h.__sorted();
    if (i >= flat.length) return;
    yield flat[i];
  }
}
function* headerPairs(h: Headers): IterableIterator<[string, string]> {
  for (let i = 0; ; i += 2) {
    const flat = h.__sorted();
    if (i >= flat.length) return;
    yield [flat[i], flat[i + 1]];
  }
}


// ---- bodies ----
// mem: an in-memory body (its stream is made on first `.body`); stream: a stream body; used: mem was consumed
interface BodyState { mem: Uint8Array | null; stream: ReadableStream | null; used: boolean }
const EMPTY = new Uint8Array(0);

function memStream(bytes: Uint8Array): ReadableStream {
  let given = false;
  return createReadableStream(() => undefined, (c: object) => {
    if (!given && bytes.length > 0) {
      given = true;
      controllerEnqueue(c, bytes);
    }
    controllerClose(c);
    return Promise.resolve(undefined);
  }, undefined, 0, undefined, true) as unknown as ReadableStream;
}
function bodyStream(b: BodyState | null): ReadableStream | null {
  if (b === null) return null;
  if (b.stream === null) {
    b.stream = memStream(b.mem as Uint8Array);
    if (b.used) handledCancel(b.stream);
  }
  return b.stream;
}
function handledCancel(s: ReadableStream): void {
  streamCancel(s, undefined).then(undefined, () => undefined);
}
function bodyUsed(b: BodyState | null): boolean {
  if (b === null) return false;
  return b.used || (b.stream !== null && streamIsDisturbed(b.stream));
}
function bodyUnusable(b: BodyState | null): boolean {
  if (b === null) return false;
  return b.used || (b.stream !== null && (streamIsDisturbed(b.stream) || streamIsLocked(b.stream)));
}
function unusableError(): TypeError {
  return new TypeError("Body is unusable: Body has already been read");
}
// fully read body (consumes it)
function consumeBytes(b: BodyState | null): Promise<Uint8Array> {
  if (b === null) return Promise.resolve(new Uint8Array(0));
  if (bodyUnusable(b)) return Promise.reject(unusableError());
  if (b.stream === null) {
    b.used = true;
    return Promise.resolve(b.mem as Uint8Array);
  }
  return readAllChunks(b.stream).then((chunks: unknown[]) => {
    const parts: Uint8Array[] = [];
    for (const c of chunks) {
      if (!__tsn2_is_view(c)) throw new TypeError("Received non-Uint8Array chunk");
      const v = c as Uint8Array;
      parts.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    }
    return parts.length === 1 ? parts[0] : concatBytes(parts);
  });
}
// the two halves of a body (clone): a mem body is shared, a stream is teed
function cloneBody(b: BodyState | null): BodyState | null {
  if (b === null) return null;
  if (b.stream === null) return { mem: b.mem, stream: null, used: false };
  const [x, y] = b.stream.tee();
  b.stream = x;
  return { mem: null, stream: y, used: false };
}

// extract a body (Fetch's "extract a body"): [state, default content-type ("" none)]
function extractBody(body: unknown, keepalive: boolean): [BodyState, string] {
  if (typeof body === "string") return [{ mem: new TextEncoder().encode(body), stream: null, used: false }, "text/plain;charset=UTF-8"];
  if (body instanceof URLSearchParams) return [{ mem: new TextEncoder().encode(body.toString()), stream: null, used: false }, "application/x-www-form-urlencoded;charset=UTF-8"];
  if (__tsn2_is_ab(body)) return [{ mem: new Uint8Array((body as ArrayBuffer).slice(0)), stream: null, used: false }, ""];
  if (__tsn2_is_view(body)) {
    const v = body as Uint8Array;
    return [{ mem: new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice(), stream: null, used: false }, ""];
  }
  if (isBlob(body)) return [{ mem: blobData(body as Blob), stream: null, used: false }, (body as Blob).type];
  if (isFormData(body)) {
    const [bytes, type] = encodeMultipart(body as FormData);
    return [{ mem: bytes, stream: null, used: false }, type];
  }
  if (isReadableStream(body)) {
    if (keepalive) throw new TypeError("keepalive");
    const s = body as ReadableStream;
    if (streamIsDisturbed(s) || streamIsLocked(s)) throw new TypeError("Response body object should not be disturbed or locked");
    return [{ mem: null, stream: s, used: false }, ""];
  }
  if (body !== null && typeof body === "object" && typeof (body as any)[Symbol.asyncIterator] === "function") {
    return [{ mem: null, stream: (globalThis as any).ReadableStream.from(body), used: false }, ""];
  }
  return [{ mem: new TextEncoder().encode(String(body)), stream: null, used: false }, "text/plain;charset=UTF-8"];
}

function bodyText(b: BodyState | null): Promise<string> {
  return consumeBytes(b).then((bytes: Uint8Array) => new TextDecoder().decode(bytes));
}
function bodyBlob(b: BodyState | null, headers: Headers): Promise<Blob> {
  return consumeBytes(b).then((bytes: Uint8Array) => {
    const ct = headers.get("content-type");
    return makeBlob(bytes, ct === null ? "" : ct.toLowerCase());
  });
}
function bodyForm(b: BodyState | null, headers: Headers): Promise<FormData> {
  return consumeBytes(b).then((bytes: Uint8Array) => {
    const ct = headers.get("content-type");
    const lower = ct === null ? "" : ct.toLowerCase();
    if (lower.startsWith("application/x-www-form-urlencoded")) return formFromUrlencoded(new TextDecoder().decode(bytes));
    if (lower.startsWith("multipart/form-data")) {
      const m = /boundary=(?:"([^"]*)"|([^;]*))/i.exec(ct as string);
      if (m === null) throw new TypeError("Failed to parse body as FormData.");
      return formFromMultipart(bytes, m[1] !== undefined ? m[1] : m[2]);
    }
    throw new TypeError('Content-Type was not one of "multipart/form-data" or "application/x-www-form-urlencoded".');
  });
}
function bodyArrayBuffer(b: BodyState | null): Promise<ArrayBuffer> {
  // a mem body's bytes may be shared with a clone: copied; bytes read from a stream are fresh
  return consumeBytes(b).then((bytes: Uint8Array) => {
    const own = b === null || bytes !== b.mem;
    return (own && bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : bytes.slice().buffer) as ArrayBuffer;
  });
}
function bodyBytes(b: BodyState | null): Promise<Uint8Array> {
  return consumeBytes(b).then((bytes: Uint8Array) => (b !== null && bytes === b.mem ? bytes.slice() : bytes));
}

// ---- Response ----
const NULL_BODY_STATUS = [101, 103, 204, 205, 304];
interface ResState { type: string; status: number; statusText: string; url: string; redirected: boolean; headers: Headers; body: BodyState | null }
const resStates = new WeakMap<object, ResState>();
function res(r: unknown): ResState {
  const s = typeof r === "object" && r !== null ? resStates.get(r) : undefined;
  if (s === undefined) throw new TypeError("Illegal invocation");
  return s;
}
function isValidReason(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 10 || c === 13 || c > 255 || (c < 32 && c !== 9) || c === 127) return false;
  }
  return true;
}
function parseUrl(input: unknown): URL {
  const s = String(input);
  try {
    return new URL(s);
  } catch (e) {
    throw new TypeError("Failed to parse URL from " + s, { cause: e });
  }
}
let makingResponse = false;

export class Response {
  constructor(body?: unknown, init?: { status?: number; statusText?: string; headers?: unknown }) {
    const st: ResState = { type: "default", status: 200, statusText: "", url: "", redirected: false, headers: undefined as unknown as Headers, body: null };
    resStates.set(this, st);
    if (makingResponse) {
      st.headers = new Headers();
      return;
    }
    if (init !== undefined && init !== null && typeof init !== "object") throw new TypeError("Response constructor: Expected init to be a dictionary.");
    const i: any = init === undefined || init === null ? {} : init;
    if (i.status !== undefined) {
      const status = Number(i.status);
      if (!(status >= 200 && status <= 599) || status !== Math.trunc(status)) {
        throw new RangeError(`init["status"] must be in the range of 200 to 599, inclusive.`);
      }
      st.status = status;
    }
    if (i.statusText !== undefined) {
      const t = String(i.statusText);
      if (!isValidReason(t)) throw new TypeError("Invalid statusText");
      st.statusText = t;
    }
    st.headers = new Headers(i.headers);
    if (body !== undefined && body !== null) {
      if (NULL_BODY_STATUS.indexOf(st.status) >= 0) throw new TypeError("Response constructor: Invalid response status code " + st.status);
      const [b, type] = extractBody(body, false);
      st.body = b;
      if (type !== "" && !st.headers.has("content-type")) st.headers.append("content-type", type);
    }
  }
  static error(): Response {
    const r = bareResponse();
    const st = res(r);
    st.type = "error";
    st.status = 0;
    return r;
  }
  static redirect(url: unknown, status?: unknown): Response {
    const u = parseUrl(url);
    const s = status === undefined ? 302 : Number(status);
    if (s !== 301 && s !== 302 && s !== 303 && s !== 307 && s !== 308) throw new RangeError("Invalid status code " + String(status));
    const r = bareResponse();
    const st = res(r);
    st.status = s;
    st.headers.set("location", u.href);
    return r;
  }
  static json(data: unknown, init?: { status?: number; statusText?: string; headers?: unknown }): Response {
    const text = JSON.stringify(data);
    if (text === undefined) throw new TypeError("Value is not JSON serializable");
    const r = new Response(text, init);
    const h = res(r).headers;
    // the string body added text/plain only when the init had no content-type: JSON's own default replaces it
    const given = init !== undefined && init !== null && init.headers !== undefined && new Headers(init.headers).has("content-type");
    if (!given) h.set("content-type", "application/json");
    return r;
  }
  get type(): string { return res(this).type; }
  get url(): string { return res(this).url; }
  get redirected(): boolean { return res(this).redirected; }
  get status(): number { return res(this).status; }
  get ok(): boolean { const s = res(this).status; return s >= 200 && s <= 299; }
  get statusText(): string { return res(this).statusText; }
  get headers(): Headers { return res(this).headers; }
  get body(): ReadableStream | null { return bodyStream(res(this).body); }
  get bodyUsed(): boolean { return bodyUsed(res(this).body); }
  text(): Promise<string> { return bodyText(res(this).body); }
  json(): Promise<any> { return bodyText(res(this).body).then((t: string) => JSON.parse(t)); }
  arrayBuffer(): Promise<ArrayBuffer> { return bodyArrayBuffer(res(this).body); }
  bytes(): Promise<Uint8Array> { return bodyBytes(res(this).body); }
  blob(): Promise<Blob> { const st = res(this); return bodyBlob(st.body, st.headers); }
  formData(): Promise<FormData> { const st = res(this); return bodyForm(st.body, st.headers); }
  clone(): Response {
    const st = res(this);
    if (bodyUnusable(st.body)) throw new TypeError("Response.clone: Body has already been consumed.");
    const r = bareResponse();
    const c = res(r);
    c.type = st.type;
    c.status = st.status;
    c.statusText = st.statusText;
    c.url = st.url;
    c.redirected = st.redirected;
    c.headers = new Headers(st.headers);
    c.body = cloneBody(st.body);
    return r;
  }
}
Object.defineProperty(Response.prototype, Symbol.toStringTag, { value: "Response", configurable: true });
function bareResponse(): Response {
  makingResponse = true;
  try {
    return new Response();
  } finally {
    makingResponse = false;
  }
}

// ---- Request ----
interface ReqState {
  method: string; url: string; headers: Headers; body: BodyState | null; signal: AbortSignal; userSignal: AbortSignal | null;
  redirect: string; cache: string; credentials: string; mode: string; keepalive: boolean; integrity: string; referrer: string;
  referrerPolicy: string; duplex: string;
}
const reqStates = new WeakMap<object, ReqState>();
function req(r: unknown): ReqState {
  const s = typeof r === "object" && r !== null ? reqStates.get(r) : undefined;
  if (s === undefined) throw new TypeError("Illegal invocation");
  return s;
}
function normalizeMethod(m: string): string {
  const up = m.toUpperCase();
  if (up === "DELETE" || up === "GET" || up === "HEAD" || up === "OPTIONS" || up === "POST" || up === "PUT") return up;
  return m;
}
function checkMethod(m: string): string {
  if (!isToken(m)) throw new TypeError("'" + m + "' is not a valid HTTP method.");
  const up = m.toUpperCase();
  if (up === "CONNECT" || up === "TRACE" || up === "TRACK") throw new TypeError("'" + m + "' HTTP method is unsupported.");
  return normalizeMethod(m);
}
function checkEnum(v: unknown, allowed: string[], what: string): string | undefined {
  if (v === undefined) return undefined;
  const s = String(v);
  // undici's webidl enum converter names no context here ("undefined")
  if (allowed.indexOf(s) < 0) throw new TypeError(`undefined: ${s} is not an accepted type. Expected one of ${allowed.join(", ")}.`);
  void what;
  return s;
}
function followSignal(s: AbortSignal | null): AbortSignal {
  return s !== null ? AbortSignal.any([s]) : new AbortController().signal;
}

export class Request {
  constructor(input?: unknown, init?: unknown) {
    if (arguments.length < 1) throw new TypeError("Request constructor: 1 argument required, but only 0 present.");
    if (init !== undefined && init !== null && typeof init !== "object") throw new TypeError("Request constructor: Expected init to be a dictionary.");
    const i: any = init === undefined || init === null ? {} : init;
    let src: ReqState | null = null;
    let st: ReqState;
    if (typeof input === "object" && input !== null && reqStates.has(input)) {
      src = req(input);
      st = {
        method: src.method, url: src.url, headers: new Headers(src.headers), body: src.body, signal: undefined as unknown as AbortSignal,
        userSignal: src.userSignal, redirect: src.redirect, cache: src.cache, credentials: src.credentials, mode: src.mode,
        keepalive: src.keepalive, integrity: src.integrity, referrer: src.referrer, referrerPolicy: src.referrerPolicy, duplex: "half",
      };
    } else {
      const u = parseUrl(input);
      if (u.username !== "" || u.password !== "") throw new TypeError("Request cannot be constructed from a URL that includes credentials: " + String(input));
      st = {
        method: "GET", url: u.href, headers: new Headers(), body: null, signal: undefined as unknown as AbortSignal, userSignal: null,
        redirect: "follow", cache: "default", credentials: "same-origin", mode: "cors", keepalive: false, integrity: "",
        referrer: "about:client", referrerPolicy: "", duplex: "half",
      };
    }
    if (i.window !== undefined && i.window !== null) throw new TypeError("RequestInit: Expected window to be null");
    if (i.dispatcher !== undefined) __tsn2_unsupported("fetch's dispatcher option");
    const mode = checkEnum(i.mode, ["navigate", "same-origin", "no-cors", "cors"], "mode");
    if (mode === "navigate") throw new TypeError("Request constructor: invalid request mode navigate.");
    const credentials = checkEnum(i.credentials, ["omit", "same-origin", "include"], "credentials");
    const cache = checkEnum(i.cache, ["default", "no-store", "reload", "no-cache", "force-cache", "only-if-cached"], "cache");
    const redirect = checkEnum(i.redirect, ["follow", "manual", "error"], "redirect");
    checkEnum(i.priority, ["high", "low", "auto"], "priority");
    checkEnum(i.duplex, ["half"], "duplex");
    if (mode !== undefined) st.mode = mode;
    if (credentials !== undefined) st.credentials = credentials;
    if (cache !== undefined) st.cache = cache;
    if (st.cache === "only-if-cached" && st.mode !== "same-origin") throw new TypeError("'only-if-cached' can be set only with 'same-origin' mode");
    if (redirect !== undefined) st.redirect = redirect;
    if (i.integrity !== undefined) st.integrity = String(i.integrity);
    if (i.keepalive !== undefined) st.keepalive = Boolean(i.keepalive);
    if (i.referrerPolicy !== undefined) st.referrerPolicy = String(i.referrerPolicy);
    if (i.referrer !== undefined) st.referrer = i.referrer === "" ? "" : String(i.referrer);
    if (i.method !== undefined) st.method = checkMethod(String(i.method));
    if (i.signal !== undefined) {
      if (i.signal !== null && !(i.signal instanceof AbortSignal)) {
        throw new TypeError("Request constructor: Expected signal (\"" + String(i.signal) + "\") to be an instance of AbortSignal.");
      }
      st.userSignal = i.signal;
    }
    if (i.headers !== undefined) st.headers = new Headers(i.headers);
    let fromInit = false;
    if (i.body !== undefined && i.body !== null) {
      if (st.method === "GET" || st.method === "HEAD") throw new TypeError("Request with GET/HEAD method cannot have body.");
      const [b, type] = extractBody(i.body, st.keepalive);
      if (b.stream !== null && i.duplex === undefined && !isBlob(i.body)) throw new TypeError("RequestInit: duplex option is required when sending a body.");
      st.body = b;
      fromInit = true;
      if (type !== "" && !st.headers.has("content-type")) st.headers.append("content-type", type);
    }
    if (!fromInit && st.body !== null && (st.method === "GET" || st.method === "HEAD")) throw new TypeError("Request with GET/HEAD method cannot have body.");
    if (src !== null && !fromInit && src.body !== null) {
      // the body moves from the source Request, which counts as used
      if (bodyUnusable(src.body)) throw new TypeError("Cannot construct a Request with a Request object that has already been used.");
      const moved = cloneBody(src.body) as BodyState;
      src.body.used = true;
      if (src.body.stream !== null) handledCancel(src.body.stream);
      st.body = moved;
    }
    st.signal = followSignal(st.userSignal);
    reqStates.set(this, st);
  }
  get method(): string { return req(this).method; }
  get url(): string { return req(this).url; }
  get headers(): Headers { return req(this).headers; }
  get destination(): string { req(this); return ""; }
  get referrer(): string { return req(this).referrer; }
  get referrerPolicy(): string { return req(this).referrerPolicy; }
  get mode(): string { return req(this).mode; }
  get credentials(): string { return req(this).credentials; }
  get cache(): string { return req(this).cache; }
  get redirect(): string { return req(this).redirect; }
  get integrity(): string { return req(this).integrity; }
  get keepalive(): boolean { return req(this).keepalive; }
  get isReloadNavigation(): boolean { req(this); return false; }
  get isHistoryNavigation(): boolean { req(this); return false; }
  get signal(): AbortSignal { return req(this).signal; }
  get duplex(): string { return req(this).duplex; }
  get body(): ReadableStream | null { return bodyStream(req(this).body); }
  get bodyUsed(): boolean { return bodyUsed(req(this).body); }
  text(): Promise<string> { return bodyText(req(this).body); }
  json(): Promise<any> { return bodyText(req(this).body).then((t: string) => JSON.parse(t)); }
  arrayBuffer(): Promise<ArrayBuffer> { return bodyArrayBuffer(req(this).body); }
  bytes(): Promise<Uint8Array> { return bodyBytes(req(this).body); }
  blob(): Promise<Blob> { const st = req(this); return bodyBlob(st.body, st.headers); }
  formData(): Promise<FormData> { const st = req(this); return bodyForm(st.body, st.headers); }
  clone(): Request {
    const st = req(this);
    if (bodyUnusable(st.body)) throw new TypeError("Request.clone: Body has already been consumed.");
    const r = new Request(st.url);
    const c = req(r);
    c.method = st.method;
    c.headers = new Headers(st.headers);
    c.redirect = st.redirect;
    c.cache = st.cache;
    c.credentials = st.credentials;
    c.mode = st.mode;
    c.keepalive = st.keepalive;
    c.integrity = st.integrity;
    c.referrer = st.referrer;
    c.referrerPolicy = st.referrerPolicy;
    c.userSignal = st.userSignal;
    c.signal = followSignal(st.userSignal);
    c.body = cloneBody(st.body);
    return r;
  }
}
Object.defineProperty(Request.prototype, Symbol.toStringTag, { value: "Request", configurable: true });

// ---- fetch ----
// The transport: one HTTP exchange. headers is [name, value, ...]; redirect 0 follow / 1 error / 2 manual. It settles
// with the response head and a body stream of Uint8Array chunks (null when the response has none), or rejects with
// fetch's TypeError (network errors) or the signal's reason (aborted). An abort after the head errors the body stream.
export interface NetResponse { status: number; statusText: string; url: string; redirected: boolean; headers: string[]; body: ReadableStream | null }
export type Transport = (method: string, url: string, headers: string[], body: Uint8Array | null, redirect: number, signal: AbortSignal | null) => Promise<NetResponse>;
let transport: Transport | undefined;
export function setTransport(t: Transport): void {
  transport = t;
}

export function fetch(input?: unknown, init?: unknown): Promise<Response> {
  let r: ReqState;
  try {
    if (arguments.length < 1) throw new TypeError("fetch: 1 argument required, but only 0 present.");
    r = req(new Request(input, init));
  } catch (e) {
    return Promise.reject(e);
  }
  const signal = r.userSignal;
  if (signal !== null && signal.aborted) return Promise.reject(signal.reason);
  const scheme = r.url.slice(0, r.url.indexOf(":"));
  if (scheme === "data" || scheme === "blob") return __tsn2_unsupported(`fetch of a ${scheme}: URL`);
  const t = transport;
  if (t === undefined) return __tsn2_unsupported("fetch reached without naming it (the network transport is linked only into programs whose text names fetch)");
  // the request body (a stream body is read whole first: the transport sends complete bodies)
  const sent: Promise<Uint8Array | null> = r.body === null ? Promise.resolve(null) : consumeBytes(r.body);
  const redirect = r.redirect === "error" ? 1 : r.redirect === "manual" ? 2 : 0;
  const method = r.method;
  return sent.then((bytes: Uint8Array | null) => {
    // aborted while the request body was being read
    if (signal !== null && signal.aborted) throw signal.reason;
    return t(method, r.url, r.headers.__flat(), bytes, redirect, signal);
  }).then((n: NetResponse) => {
    const out = bareResponse();
    const st = res(out);
    st.type = "basic";
    st.status = n.status;
    st.statusText = n.statusText;
    st.url = n.url;
    st.redirected = n.redirected;
    const h = st.headers;
    for (let k = 0; k + 1 < n.headers.length; k += 2) h.append(n.headers[k], n.headers[k + 1]);
    let body = n.body;
    if (body !== null && (method === "HEAD" || method === "CONNECT" || NULL_BODY_STATUS.indexOf(n.status) >= 0)) {
      handledCancel(body);
      body = null;
    }
    st.body = body === null ? null : { mem: null, stream: body, used: false };
    return out;
  });
}

// the error fetch rejects with for a network failure: TypeError(message) with a cause (name, message, code)
export function fetchError(message: string, causeName: string, causeMessage: string, causeCode: string): TypeError {
  if (causeName === "") return new TypeError(message);
  const cause = new Error(causeMessage);
  if (causeName !== "Error") Object.defineProperty(cause, "name", { value: causeName, writable: true, enumerable: false, configurable: true });
  if (causeCode !== "") (cause as any).code = causeCode;
  return new TypeError(message, { cause });
}

// Node's globals: fetch is an enumerable data property, the classes non-enumerable ones
defineGlobal("fetch", fetch, true);
for (const [k, v] of [["Headers", Headers], ["Request", Request], ["Response", Response]] as [string, unknown][]) defineGlobal(k, v);
