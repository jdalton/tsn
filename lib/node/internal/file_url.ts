// Percent-decoding and file: URL paths, shared by url.ts and the modules that take a file: URL as a path (fs, child_process,
// module) without loading the whole URL class.
import { codedTypeError } from "./errors.ts";

export function hexValue(c: number): number {
  if (c >= 48 && c <= 57) return c - 48;
  if (c >= 65 && c <= 70) return c - 55;
  if (c >= 97 && c <= 102) return c - 87;
  return -1;
}

export function utf8Decode(bytes: number[], strict: boolean): string | null {
  let out = "";
  let cp = 0;
  let seen = 0;
  let needed = 0;
  let lower = 0x80;
  let upper = 0xbf;
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    if (needed === 0) {
      if (b <= 0x7f) {
        out += String.fromCodePoint(b);
      } else if (b >= 0xc2 && b <= 0xdf) {
        needed = 1;
        cp = b & 0x1f;
      } else if (b >= 0xe0 && b <= 0xef) {
        if (b === 0xe0) lower = 0xa0;
        if (b === 0xed) upper = 0x9f;
        needed = 2;
        cp = b & 0xf;
      } else if (b >= 0xf0 && b <= 0xf4) {
        if (b === 0xf0) lower = 0x90;
        if (b === 0xf4) upper = 0x8f;
        needed = 3;
        cp = b & 0x7;
      } else {
        if (strict) return null;
        out += "\uFFFD";
      }
      i++;
      continue;
    }
    if (b < lower || b > upper) {
      // This byte does not fit: discard what was accumulated, and re-read this byte as a new start
      if (strict) return null;
      cp = 0;
      needed = 0;
      seen = 0;
      lower = 0x80;
      upper = 0xbf;
      out += "\uFFFD";
      continue;
    }
    lower = 0x80;
    upper = 0xbf;
    cp = cp * 64 + (b & 0x3f);
    seen++;
    if (seen === needed) {
      out += String.fromCodePoint(cp);
      cp = 0;
      needed = 0;
      seen = 0;
    }
    i++;
  }
  if (needed !== 0) {
    if (strict) return null;
    out += "\uFFFD";
  }
  return out;
}

// Decode percent-escapes like decodeURIComponent: returns null on a malformed % or non-UTF-8 result (the caller throws URIError).
export function decodeComponentStrict(s: string): string | null {
  let out = "";
  let i = 0;
  const n = s.length;
  while (i < n) {
    if (s.charCodeAt(i) !== 37) {
      // Copy a run without % as-is
      let j = i;
      while (j < n && s.charCodeAt(j) !== 37) j++;
      out += s.slice(i, j);
      i = j;
      continue;
    }
    // Decode a run of consecutive %XX together
    const run: number[] = [];
    while (i < n && s.charCodeAt(i) === 37) {
      if (i + 2 >= n) return null;
      const hi = hexValue(s.charCodeAt(i + 1));
      const lo = hexValue(s.charCodeAt(i + 2));
      if (hi < 0 || lo < 0) return null;
      run.push(hi * 16 + lo);
      i += 3;
    }
    const text = utf8Decode(run, true);
    if (text === null) return null;
    out += text;
  }
  return out;
}

// A file: URL (a URL object, or anything with protocol / hostname / pathname) -> POSIX path, with Node's errors
// (getPathFromURLPosix): not the file scheme, a host, an escaped slash in the path; undecodable escapes are a URIError.
export function pathFromFileURL(url: { protocol: string; hostname: string; pathname: string }): string {
  if (url.protocol !== "file:") throw codedTypeError("ERR_INVALID_URL_SCHEME", "The URL must be of scheme file");
  if (url.hostname !== "") throw codedTypeError("ERR_INVALID_FILE_URL_HOST", 'File URL host must be "localhost" or empty on linux');
  const pathname = url.pathname;
  for (let n = 0; n < pathname.length; n++) {
    if (pathname.charCodeAt(n) === 37 && pathname.charCodeAt(n + 1) === 50 && (pathname.charCodeAt(n + 2) === 70 || pathname.charCodeAt(n + 2) === 102)) {
      throw codedTypeError("ERR_INVALID_FILE_URL_PATH", "File URL path must not include encoded / characters");
    }
  }
  return decodeComponent(pathname);
}

// decodeURIComponent (not a v2 global yet)
export function decodeComponent(s: string): string {
  const d = decodeComponentStrict(s);
  if (d === null) throw new URIError("URI malformed");
  return d;
}

// String.prototype.toWellFormed (not in v2 yet): every lone surrogate becomes U+FFFD
export function toWellFormed(s: string): string {
  let out = "";
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0xd800 || c > 0xdfff) continue;
    if (c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) {
        i++;
        continue;
      }
    }
    out += s.slice(start, i) + "\ufffd";
    start = i + 1;
  }
  return start === 0 ? s : out + s.slice(start);
}
