// Node's url module for v2: URL / URLSearchParams (internal/url.ts, also the globals), fileURLToPath, pathToFileURL,
// urlToHttpOptions. POSIX paths only; percent-escapes are encoded and decoded as UTF-8 bytes (same as Node).
// Ported from v1's lib/node/url.ts: fileURLToPath takes a string or a URL again (v1 split it in two).
import { URL, URLSearchParams } from "./internal/url.ts";
import { pathFromFileURL, decodeComponent } from "./internal/file_url.ts";
import { invalidArgType } from "./internal/errors.ts";
import { defineGlobal } from "./internal/globals.ts";

export { URL, URLSearchParams };

// the globals this module implements (nodelib::GLOBALS) on the global object
defineGlobal("URL", URL);
defineGlobal("URLSearchParams", URLSearchParams);

declare function __tsn2_cwd(): string | undefined;

const HEX = "0123456789ABCDEF";

const CHAR_SLASH = 47; // "/"

// ---- encoding: path → file:// URL ----

// Whether this byte should be written as %XX. Node's URL escapes these characters when writing the pathname.
function needsEscape(code: number): boolean {
  if (code <= 32) return true; // control characters and space
  if (code >= 127) return true; // non-ASCII (each byte of UTF-8) and DEL
  if (code === 34 || code === 35 || code === 37) return true; // " # %
  if (code === 60 || code === 62 || code === 63) return true; // < > ?
  if (code === 91 || code === 92 || code === 93 || code === 94) return true; // [ \ ] ^
  if (code === 96) return true; // `
  if (code >= 123 && code <= 126) return true; // { | } ~
  return false;
}

// Write one byte as %XX (uppercase hexadecimal).
function escapeByte(code: number): string {
  const hi = Math.floor(code / 16);
  const lo = code % 16;
  return "%" + HEX.charAt(hi) + HEX.charAt(lo);
}

// Walk the path by code point: ASCII characters that need escaping are written as %XX, the rest of ASCII is copied as-is;
// non-ASCII characters are first encoded to UTF-8, and each byte is written as %XX (a string's charCodeAt gives UTF-16 code units, not bytes, so we encode it ourselves).
function encodePath(path: string): string {
  let out = "";
  for (const ch of path) {
    let cp = ch.codePointAt(0) ?? 0;
    if (cp < 128) {
      out += needsEscape(cp) ? escapeByte(cp) : ch;
      continue;
    }
    if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd; // a lone surrogate code unit can't be written as UTF-8: write it as the replacement character like Node
    if (cp < 0x800) {
      out += escapeByte(0xc0 + Math.floor(cp / 64)) + escapeByte(0x80 + (cp % 64));
    } else if (cp < 0x10000) {
      out += escapeByte(0xe0 + Math.floor(cp / 4096)) + escapeByte(0x80 + (Math.floor(cp / 64) % 64)) + escapeByte(0x80 + (cp % 64));
    } else {
      out += escapeByte(0xf0 + Math.floor(cp / 262144)) + escapeByte(0x80 + (Math.floor(cp / 4096) % 64)) + escapeByte(0x80 + (Math.floor(cp / 64) % 64)) + escapeByte(0x80 + (cp % 64));
    }
  }
  return out;
}

// Turn the path into an absolute path, resolving . and .. (same as what path.resolve does with a single argument).
// It doesn't use lib/node/path.ts here; it has its own copy (back when string positions were counted in bytes, the one over there would slice incorrectly; now positions are counted in UTF-16 code units, so either works).
function toAbsolute(path: string): string {
  let full = path;
  if (full.length === 0 || full.charCodeAt(0) !== CHAR_SLASH) full = (__tsn2_cwd() ?? "") + "/" + full;
  const parts = full.split("/");
  const out: string[] = [];
  for (const part of parts) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (out.length > 0) out.pop();
      continue;
    }
    out.push(part);
  }
  return "/" + out.join("/");
}

// Like pathToFileURL: first make the path absolute, then encode it.
export function pathToFileURL(filepath: string, options?: { windows?: boolean }): URL {
  if (typeof filepath !== "string") throw invalidArgType("path", "string", filepath);
  if (options !== undefined && options.windows === true) throw new Error("v2: pathToFileURL with windows: true not supported yet");
  let resolved = toAbsolute(filepath);
  // When the original path ends with a slash, the URL must also end with a slash (path.resolve would strip that slash)
  if (filepath.endsWith("/") && !resolved.endsWith("/")) resolved += "/";
  return new URL("file://" + encodePath(resolved));
}

// ---- decoding: file:// URL → path ----

// file: URL (string or URL object) → POSIX path. The error cases match Node: not the file scheme, a host, an escaped slash
// in the path are TypeErrors with a code; percent-escapes that do not decode are a URIError.
export function fileURLToPath(path: string | URL, options?: { windows?: boolean }): string {
  if (options !== undefined && options.windows === true) throw new Error("v2: fileURLToPath with windows: true not supported yet");
  let url: URL;
  if (typeof path === "string") url = new URL(path);
  else if (path instanceof URL) url = path;
  else throw invalidArgType("path", "string or an instance of URL", path);
  return pathFromFileURL(url);
}

// Taking a URL apart for http.request / https.request (Node's lib/internal/url.js urlToHttpOptions)
export function urlToHttpOptions(url: URL): { [k: string]: unknown } {
  if (url === null || typeof url !== "object") throw invalidArgType("url", "object", url);
  const host = url.hostname;
  const out: { [k: string]: unknown } = {
    protocol: url.protocol,
    hostname: host.startsWith("[") && host.endsWith("]") ? host.slice(1, host.length - 1) : host,
    hash: url.hash,
    search: url.search,
    pathname: url.pathname,
    path: `${url.pathname || ""}${url.search || ""}`,
    href: url.href,
  };
  if (url.port !== "") out.port = Number(url.port);
  if (url.username || url.password) out.auth = `${decodeComponent(url.username)}:${decodeComponent(url.password)}`;
  return out;
}

// url.format(urlObject[, options]) for a WHATWG URL (Node's binding format: the href without the parts the options drop);
// the legacy string / urlObject forms need url.parse's Url: not supported yet
declare function __tsn2_unsupported(what: string): never;
export function format(urlObject: unknown, options?: unknown): string {
  if (urlObject instanceof URL) {
    let fragment = true, unicode = false, search = true, auth = true;
    if (options !== undefined && options !== null) {
      if (typeof options !== "object") throw invalidArgType("options", "object", options);
      const o = options as { fragment?: unknown; unicode?: unknown; search?: unknown; auth?: unknown };
      if (o.fragment !== undefined && o.fragment !== null) fragment = Boolean(o.fragment);
      if (o.unicode !== undefined && o.unicode !== null) unicode = Boolean(o.unicode);
      if (o.search !== undefined && o.search !== null) search = Boolean(o.search);
      if (o.auth !== undefined && o.auth !== null) auth = Boolean(o.auth);
    }
    const u = new URL(urlObject.href);
    if (!fragment) u.hash = "";
    if (!search) u.search = "";
    if (!auth) {
      u.username = "";
      u.password = "";
    }
    if (unicode && u.hostname.indexOf("xn--") !== -1) __tsn2_unsupported("url.format with unicode: true of a punycode host");
    return u.href;
  }
  __tsn2_unsupported("url.format of a string or legacy url object (url.parse)");
}

export default { format: format, URL: URL, URLSearchParams: URLSearchParams, fileURLToPath: fileURLToPath, pathToFileURL: pathToFileURL, urlToHttpOptions: urlToHttpOptions };
