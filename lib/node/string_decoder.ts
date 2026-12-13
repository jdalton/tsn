/**
 * This file is a port of the npm package string_decoder (v1.3.0), which is also the source of Node's core module string_decoder.
 *
 * Copyright Joyent, Inc. and other Node contributors.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a
 * copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to permit
 * persons to whom the Software is furnished to do so, subject to the
 * following conditions:
 *
 * The above copyright notice and this permission notice shall be included
 * in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
 * OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
 * NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
 * USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * Source: https://github.com/nodejs/string_decoder/blob/master/lib/string_decoder.js (v1.3.0)
 * Upstream npm package: https://www.npmjs.com/package/string_decoder
 *
 * v2: copied from v1's lib/node/string_decoder.ts (Buffer imported from buffer.ts; an unknown encoding is Node 24's
 * ERR_UNKNOWN_ENCODING TypeError; write / end accept any TypedArray or DataView, as Node 24 does).
 *
 * What was changed during the port (also itemized in the "patch list" in tests/cases-node/DSNODE-REPORT.md):
 * - Upstream uses the `this.text = utf8Text` approach of "swapping several functions per encoding" (the functions use this); here it is changed into
 *   text / fillLast / end methods on the class, dispatching on this.kind to the utf16Text / base64Text methods.
 * - UTF-8 is not upstream's (utf8CheckIncomplete / utf8FillLast gave one U+FFFD where Node 24 gives several, e.g. for an
 *   invalid sequence cut across chunks, and at end()): utf8Write follows Node's native decoder (src/string_decoder.cc).
 * - Upstream's Buffer comes from the safe-buffer package; here it uses the global Buffer directly.
 * - The `undefined` meaning "a few more bytes are still needed" return value is kept unchanged (the return type is written as string | undefined).
 * - After end(), lastNeed / lastTotal are zeroed (Node v24's end flushes the buffered bytes, so the decoder can be used again;
 *   the npm 1.3.0 version does not zero them). The tests compare byte-by-byte against Node v24 installed on this machine, so it follows current Node behavior.
 * - write returns a string unchanged when it receives one (Node v24 behavior; npm 1.3.0 only accepts Buffer).
 */

import { Buffer } from "./buffer.ts";
import { ArrayBuffer } from "./internal/bytes.ts";
import { codedTypeError, describeReceived } from "./internal/errors.ts";

// Any byte view as a Buffer over the same bytes (Node 24 takes a Buffer, TypedArray or DataView).
function asBuffer(v: unknown): Buffer {
  if (v instanceof Buffer) return v;
  if (ArrayBuffer.isView(v)) {
    const u = v as Uint8Array;
    return Buffer.from(u.buffer, u.byteOffset, u.byteLength);
  }
  throw codedTypeError("ERR_INVALID_ARG_TYPE", 'The "buf" argument must be an instance of Buffer, TypedArray, or DataView. ' + describeReceived(v));
}

const ENC_UTF8 = 0;
const ENC_UTF16LE = 1;
const ENC_BASE64 = 2;
const ENC_SIMPLE = 3;

// A local version of Buffer.isEncoding (the name list matches upstream's isEncoding).
function isEncoding(enc: string): boolean {
  const e = enc.toLowerCase();
  if (e === "hex" || e === "utf8" || e === "utf-8" || e === "ascii" || e === "binary") return true;
  if (e === "base64" || e === "ucs2" || e === "ucs-2") return true;
  if (e === "utf16le" || e === "utf-16le" || e === "raw") return true;
  return false;
}

function _normalizeEncoding(enc: string | undefined): string | undefined {
  if (!enc) return "utf8";
  let retried = false;
  while (true) {
    switch (enc) {
      case "utf8":
      case "utf-8":
        return "utf8";
      case "ucs2":
      case "ucs-2":
      case "utf16le":
      case "utf-16le":
        return "utf16le";
      case "latin1":
      case "binary":
        return "latin1";
      case "base64":
      case "base64url":
      case "ascii":
      case "hex":
        return enc;
      default:
        if (retried) return undefined;
        enc = enc.toLowerCase();
        retried = true;
    }
  }
}

// Do not cache `Buffer.isEncoding` when checking encoding names as some
// modules monkey-patch it to support additional encodings
function normalizeEncoding(enc: string | undefined): string {
  const nenc = _normalizeEncoding(enc);
  if (nenc === undefined) {
    if (enc === undefined || !isEncoding(enc)) throw codedTypeError("ERR_UNKNOWN_ENCODING", "Unknown encoding: " + String(enc));
    return enc;
  }
  return nenc;
}

// StringDecoder provides an interface for efficiently splitting a series of
// buffers into a series of JS strings without breaking apart multi-byte
// characters.
export class StringDecoder {
  encoding: string;
  kind: number;
  lastNeed: number;
  lastTotal: number;
  lastChar: Buffer;
  constructor(encoding?: string) {
    this.encoding = normalizeEncoding(encoding);
    this.lastNeed = 0;
    this.lastTotal = 0;
    const e = this.encoding;
    if (e === "utf16le") {
      this.kind = ENC_UTF16LE;
      this.lastChar = Buffer.allocUnsafe(4);
    } else if (e === "utf8") {
      this.kind = ENC_UTF8;
      this.lastChar = Buffer.allocUnsafe(4);
    } else if (e === "base64" || e === "base64url") {
      this.kind = ENC_BASE64;
      this.lastChar = Buffer.allocUnsafe(3);
    } else {
      // Single-byte encodings (ascii, latin1, hex): write hands them directly to Buffer, no need to buffer bytes
      this.kind = ENC_SIMPLE;
      this.lastChar = Buffer.allocUnsafe(1);
    }
  }

  write(input: ArrayBufferView | string): string {
    // In Node, write returns a string unchanged when it receives one (it's not bytes to decode).
    if (typeof input === "string") return input;
    const buf = asBuffer(input);
    if (buf.length === 0) return "";
    if (this.kind === ENC_SIMPLE) return buf.toString(this.encoding);
    if (this.kind === ENC_UTF8) return this.utf8Write(buf);
    let r = "";
    let got = false;
    let i = 0;
    if (this.lastNeed !== 0) {
      const filled = this.fillLast(buf);
      if (filled === undefined) return "";
      r = filled;
      got = true;
      i = this.lastNeed;
      this.lastNeed = 0;
    } else {
      i = 0;
    }
    if (i < buf.length) {
      const rest = this.text(buf, i);
      return got ? r + rest : rest;
    }
    return got ? r : "";
  }

  // Dump out the buffered half-character (Node's flush): after calling, the decoder can be used again.
  end(buf?: ArrayBufferView | string): string {
    let ret = "";
    if (buf !== undefined) ret = this.write(buf);
    if (this.lastNeed === 0) return ret;
    const tail = this.flush();
    this.lastNeed = 0;
    this.lastTotal = 0;
    return ret + tail;
  }

  // The half-character left from the previous chunk, converted to a string per encoding (utf8: its bytes decoded, U+FFFD for each maximal invalid subpart).
  flush(): string {
    if (this.kind === ENC_UTF8) return this.lastChar.toString("utf8", 0, this.lastTotal - this.lastNeed);
    if (this.kind === ENC_UTF16LE) return this.lastChar.toString("utf16le", 0, this.lastTotal - this.lastNeed);
    return this.lastChar.toString(this.encoding, 0, 3 - this.lastNeed);
  }

  // Returns all complete characters in a Buffer (dispatched by encoding to one of the three below).
  text(buf: Buffer, i: number): string {
    if (this.kind === ENC_UTF16LE) return this.utf16Text(buf, i);
    return this.base64Text(buf, i);
  }

  // Attempts to complete a partial non-UTF-8 character using bytes from a Buffer
  // (utf8: utf8Write).
  fillLast(buf: Buffer): string | undefined {
    if (this.lastNeed <= buf.length) {
      buf.copy(this.lastChar, this.lastTotal - this.lastNeed, 0, this.lastNeed);
      return this.lastChar.toString(this.encoding, 0, this.lastTotal);
    }
    buf.copy(this.lastChar, this.lastTotal - this.lastNeed, 0, buf.length);
    this.lastNeed -= buf.length;
    return undefined;
  }

  // UTF-8 as Node's native decoder (src/string_decoder.cc DecodeData): the bytes of a character cut at the end of a chunk
  // are kept (lastChar[0 .. lastTotal - lastNeed), lastNeed still missing); a byte that should continue it and does not ends
  // it early. Whatever is decoded goes through Buffer's decoder as it is (U+FFFD for each maximal invalid subpart), so the
  // result is the decoding of all the bytes so far, the cut character held back.
  utf8Write(buf: Buffer): string {
    let i = 0, n = buf.length;
    let prepend = "";
    if (this.lastNeed > 0) {
      let have = this.lastTotal - this.lastNeed;
      let need = this.lastNeed;
      while (i < n && need > 0 && (buf[i] & 0xc0) === 0x80) { this.lastChar[have++] = buf[i++]; need--; }
      if (i < n) need = 0;   // (a byte that is not a continuation: the character ends here)
      this.lastNeed = need;
      this.lastTotal = have + need;
      if (need > 0) return "";
      prepend = this.lastChar.toString("utf8", 0, have);
      this.lastTotal = 0;
      if (i === n) return prepend;
    }
    let keep = 0;
    if (buf[n - 1] & 0x80) {
      // where the character of the last byte begins (at most 4 bytes back): kept when it is not complete
      for (let j = n - 1; ; j--) {
        keep++;
        const c = buf[j];
        if ((c & 0xc0) === 0x80) { if (keep >= 4 || j === i) { keep = 0; break; } continue; }
        const want = (c & 0xe0) === 0xc0 ? 2 : (c & 0xf0) === 0xe0 ? 3 : (c & 0xf8) === 0xf0 ? 4 : 0;
        if (want <= keep) keep = 0;
        else { this.lastNeed = want - keep; this.lastTotal = want; for (let k = 0; k < keep; k++) this.lastChar[k] = buf[j + k]; }
        break;
      }
    }
    const body = buf.toString("utf8", i, n - keep);
    return prepend === "" ? body : prepend + body;
  }

  // UTF-16LE typically needs two bytes per character, but even if we have an even
  // number of bytes available, we need to check if we end on a leading/high
  // surrogate. In that case, we need to wait for the next two bytes in order to
  // decode the last character properly.
  utf16Text(buf: Buffer, i: number): string {
    if ((buf.length - i) % 2 === 0) {
      const r = buf.toString("utf16le", i);
      if (r.length > 0) {
        const c = r.charCodeAt(r.length - 1);
        if (c >= 0xd800 && c <= 0xdbff) {
          this.lastNeed = 2;
          this.lastTotal = 4;
          this.lastChar[0] = buf[buf.length - 2];
          this.lastChar[1] = buf[buf.length - 1];
          return r.slice(0, -1);
        }
      }
      return r;
    }
    this.lastNeed = 1;
    this.lastTotal = 2;
    this.lastChar[0] = buf[buf.length - 1];
    return buf.toString("utf16le", i, buf.length - 1);
  }

  base64Text(buf: Buffer, i: number): string {
    const n = (buf.length - i) % 3;
    if (n === 0) return buf.toString(this.encoding, i);
    this.lastNeed = 3 - n;
    this.lastTotal = 3;
    if (n === 1) {
      this.lastChar[0] = buf[buf.length - 1];
    } else {
      this.lastChar[0] = buf[buf.length - 2];
      this.lastChar[1] = buf[buf.length - 1];
    }
    return buf.toString(this.encoding, i, buf.length - n);
  }
}

export default { StringDecoder: StringDecoder };
