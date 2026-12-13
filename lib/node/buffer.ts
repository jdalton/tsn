// Node's buffer module for v2 (lib/buffer.js): Buffer is a Uint8Array subclass (Node's FastBuffer) with the Node
// statics and methods; encodings and bulk byte operations are natives (rt/tsn2_bytes.h), the rest is TypeScript.
import { Uint8Array, ArrayBuffer, bytesPerElement, taSource } from "./internal/bytes.ts";
import { invalidArgType, outOfRange, codedError, codedTypeError, codedRangeError } from "./internal/errors.ts";
import { defineGlobal, defineGlobalAccessor } from "./internal/globals.ts";

declare function __tsn2_buf_from_string(nt: unknown, s: string, enc: string): any;
declare function __tsn2_buf_to_string(v: unknown, enc: string, start: number, end: number): string;
declare function __tsn2_buf_write(v: unknown, s: string, offset: number, length: number, enc: string): number;
declare function __tsn2_byte_length(s: string, enc: string): number;
declare function __tsn2_bytes_cmp(a: unknown, as: number, ae: number, b: unknown, bs: number, be: number): number;
declare function __tsn2_bytes_index(hay: unknown, needle: unknown, byteOffset: number, forward: boolean): number;
declare function __tsn2_bytes_copy(dst: unknown, dstStart: number, src: unknown, srcStart: number, srcEnd: number): number;
declare function __tsn2_class_callable(c: unknown): void;
declare function __tsn2_statics_enum(c: unknown): void;
declare function __tsn2_ta_new(nt: unknown, ek: number, a: unknown, b: unknown, c: unknown): any;
declare function __tsn2_ta_alloc_unsafe(nt: unknown, size: number): any;
declare function __tsn2_ab_alloc_unsafe(size: number): any;
declare function __tsn2_ta_view(nt: unknown, ek: number, ab: unknown, byteOffset: number, len: number): any;
declare function __tsn2_ta_buffer(v: unknown): any;
declare function __tsn2_ta_off(v: unknown): number;
declare function __tsn2_ta_ek(v: unknown): number;
declare function __tsn2_ta_fill(v: unknown, value: unknown, start: number, end: number): void;
declare function __tsn2_is_ab(v: unknown): boolean;
declare function __tsn2_is_view(v: unknown): boolean;
declare function __tsn2_dv_get(v: unknown, byteOffset: unknown, ek: number, le: unknown): any;
declare function __tsn2_dv_set(v: unknown, byteOffset: unknown, ek: number, value: unknown, le: unknown): void;

export const kMaxLength = 9007199254740991;
export const kStringMaxLength = 536870888;
export const constants = { MAX_LENGTH: kMaxLength, MAX_STRING_LENGTH: kStringMaxLength };
export const INSPECT_MAX_BYTES = 50;

// normalizeEncoding (lib/internal/util.js); undefined for unknown names
export function normalizeEncoding(enc: unknown): string | undefined {
  if (enc === undefined || enc === null || enc === "utf8" || enc === "utf-8") return "utf8";
  const e = String(enc).toLowerCase();
  switch (e) {
    case "utf8": case "utf-8": return "utf8";
    case "ucs2": case "ucs-2": case "utf16le": case "utf-16le": return "utf16le";
    case "latin1": case "binary": return "latin1";
    case "base64": return "base64";
    case "base64url": return "base64url";
    case "hex": return "hex";
    case "ascii": return "ascii";
    case "": return "utf8";
  }
  return undefined;
}
function encodingOrThrow(enc: unknown): string {
  const e = normalizeEncoding(enc);
  if (e === undefined) throw codedTypeError("ERR_UNKNOWN_ENCODING", `Unknown encoding: ${String(enc)}`);
  return e;
}

function checkSize(size: unknown): number {
  if (typeof size !== "number") throw invalidArgType("size", "number", size);
  if (!(size >= 0 && size <= kMaxLength)) throw outOfRange("size", `>= 0 && <= ${kMaxLength}`, size);
  return size;
}

// Node's 8 KiB Buffer slab pool for Buffer.allocUnsafe (sizes < Buffer.poolSize >>> 1)
let poolSize = 8192;
let poolOffset = 8193;
let allocPool: any = null;
let zeroAb: any = null;
function createPool(): void {
  poolSize = Buffer.poolSize;
  allocPool = __tsn2_ab_alloc_unsafe(poolSize);
  poolOffset = 0;
}
function allocPoolSlice(size: number): Buffer {
  if (size === 0) {
    if (zeroAb === null) zeroAb = __tsn2_ab_alloc_unsafe(0);
    return __tsn2_ta_view(Buffer, 1, zeroAb, 0, 0);
  }
  const ps = Buffer.poolSize;
  if (size < (ps >>> 1)) {
    if (allocPool === null || ps !== poolSize || size > poolSize - poolOffset) createPool();
    const b: Buffer = __tsn2_ta_view(Buffer, 1, allocPool, poolOffset, size);
    poolOffset += size;
    if (poolOffset & 7) {
      poolOffset |= 7;
      poolOffset++;
    }
    return b;
  }
  return __tsn2_ta_alloc_unsafe(Buffer, size);
}

export class Buffer extends Uint8Array {
  // new Buffer(string[, encoding]) (deprecated, still common in older packages): the string's bytes, as Buffer.from
  // @ts-ignore (no super())
  constructor(a?: any, b?: any, c?: any) {
    return __tsn2_ta_new(new.target, 1, typeof a === "string" ? Buffer.from(a, b) : taSource(a), typeof a === "string" ? undefined : b, c);
  }

  static from(value: unknown, encodingOrOffset?: unknown, length?: unknown): Buffer {
    if (typeof value === "string") return __tsn2_buf_from_string(Buffer, value, encodingOrThrow(encodingOrOffset));
    if (typeof value === "object" && value !== null) {
      if (__tsn2_is_ab(value)) {
        const len = (value as ArrayBuffer).byteLength;
        let off = encodingOrOffset === undefined ? 0 : Math.trunc(Number(encodingOrOffset));
        if (off !== off) off = 0;
        if (off > len) throw codedRangeError("ERR_BUFFER_OUT_OF_BOUNDS", '"offset" is outside of buffer bounds');
        let n = length === undefined ? len - off : Math.trunc(Number(length));
        if (n !== n || n < 0) n = 0;
        if (off + n > len) throw codedRangeError("ERR_BUFFER_OUT_OF_BOUNDS", '"length" is outside of buffer bounds');
        return __tsn2_ta_view(Buffer, 1, value, off, n);
      }
      if (__tsn2_is_view(value)) {
        const v = value as any;
        if (__tsn2_ta_ek(v) <= 2 || __tsn2_ta_ek(v) === 11) {
          const r = __tsn2_ta_new(Buffer, 1, v.byteLength, undefined, undefined);
          __tsn2_bytes_copy(r, 0, v, 0, v.byteLength);
          return r;
        }
        return __tsn2_ta_new(Buffer, 1, v, undefined, undefined);
      }
      const vo = (value as any).valueOf();
      if (vo !== value && vo !== null && vo !== undefined && (typeof vo === "string" || typeof vo === "object")) return Buffer.from(vo, encodingOrOffset, length);
      if (Array.isArray(value)) return __tsn2_ta_new(Buffer, 1, value, undefined, undefined);
      const t = (value as any).type;
      if (t === "Buffer" && Array.isArray((value as any).data)) return __tsn2_ta_new(Buffer, 1, (value as any).data, undefined, undefined);
      if (typeof (value as any).length === "number") return __tsn2_ta_new(Buffer, 1, value, undefined, undefined);
    }
    throw invalidArgType("first argument", "string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object", value);
  }

  static alloc(size: number, fill?: unknown, encoding?: string): Buffer {
    const b: Buffer = __tsn2_ta_new(Buffer, 1, checkSize(size), undefined, undefined);
    if (fill !== undefined && fill !== 0 && size > 0) b.fill(fill as any, 0, b.length, encoding);
    return b;
  }
  static allocUnsafe(size: number): Buffer {
    return allocPoolSlice(Math.trunc(checkSize(size)));
  }
  declare static allocUnsafeSlow: (size: number) => Buffer;
  static isBuffer(v: unknown): boolean {
    return v instanceof Buffer;
  }
  static isEncoding(enc: unknown): boolean {
    return typeof enc === "string" && enc.length !== 0 && normalizeEncoding(enc) !== undefined;
  }
  static byteLength(s: unknown, encoding?: string): number {
    if (typeof s === "string") {
      if (encoding === undefined || encoding === "utf8" || encoding === "utf-8") return __tsn2_byte_length(s, "utf8");
      const e = normalizeEncoding(encoding);
      return __tsn2_byte_length(s, e === undefined ? "utf8" : e);
    }
    if (__tsn2_is_view(s) || __tsn2_is_ab(s)) return (s as any).byteLength;
    throw invalidArgType("string", "string or an instance of Buffer or ArrayBuffer", s);
  }
  static compare(a: unknown, b: unknown): number {
    if (!(a instanceof Uint8Array)) throw invalidArgType("buf1", "an instance of Buffer or Uint8Array", a);
    if (!(b instanceof Uint8Array)) throw invalidArgType("buf2", "an instance of Buffer or Uint8Array", b);
    return __tsn2_bytes_cmp(a, 0, a.length, b, 0, b.length);
  }
  static concat(list: readonly Uint8Array[], totalLength?: number): Buffer {
    if (!Array.isArray(list)) throw invalidArgType("list", "an instance of Array", list);
    if (list.length === 0) return Buffer.alloc(0);
    let total = 0;
    if (totalLength === undefined) {
      for (let i = 0; i < list.length; i++) {
        if (!(list[i] instanceof Uint8Array)) throw invalidArgType(`list[${i}]`, "an instance of Buffer or Uint8Array", list[i]);
        total += list[i].length;
      }
    } else {
      // validateOffset(length, "length")
      if (typeof totalLength !== "number") throw invalidArgType("length", "number", totalLength);
      if (!Number.isInteger(totalLength)) throw outOfRange("length", "an integer", totalLength);
      if (totalLength < 0 || totalLength > kMaxLength) throw outOfRange("length", `>= 0 && <= ${kMaxLength}`, totalLength);
      total = totalLength;
    }
    const out = Buffer.allocUnsafe(total);
    let pos = 0;
    for (let i = 0; i < list.length && pos < total; i++) {
      const b = list[i];
      if (!(b instanceof Uint8Array)) throw invalidArgType(`list[${i}]`, "an instance of Buffer or Uint8Array", b);
      pos += __tsn2_bytes_copy(out, pos, b, 0, Math.min(b.length, total - pos));
    }
    if (pos < total) __tsn2_ta_fill(out, 0, pos, total);
    return out;
  }
  static of(...items: number[]): Buffer {
    return __tsn2_ta_new(Buffer, 1, items, undefined, undefined);
  }
  static poolSize = 8192;

  get parent(): ArrayBuffer {
    return this.buffer;
  }
  get offset(): number {
    return this.byteOffset;
  }

  toString(encoding?: string, start?: number, end?: number): string {
    const len = this.length;
    if (encoding === undefined && start === undefined && end === undefined) return __tsn2_buf_to_string(this, "utf8", 0, len);
    let s = start === undefined ? 0 : Math.trunc(Number(start));
    if (!(s > 0)) s = 0;
    if (s >= len) return "";
    let e = end === undefined ? len : Math.trunc(Number(end));
    if (e > len || e !== e) e = end === undefined ? len : e !== e ? 0 : len;
    if (e <= s) return "";
    return __tsn2_buf_to_string(this, encoding === undefined ? "utf8" : encodingOrThrow(encoding), s, e);
  }
  toLocaleString(encoding?: string, start?: number, end?: number): string {
    return this.toString(encoding, start, end);
  }
  toJSON(): { type: "Buffer"; data: number[] } {
    const data: number[] = [];
    for (let i = 0; i < this.length; i++) data.push(this[i]);
    return { type: "Buffer", data };
  }
  equals(other: Uint8Array): boolean {
    if (!(other instanceof Uint8Array)) throw invalidArgType("otherBuffer", "an instance of Buffer or Uint8Array", other);
    return this.length === other.length && __tsn2_bytes_cmp(this, 0, this.length, other, 0, other.length) === 0;
  }
  compare(target: Uint8Array, targetStart?: number, targetEnd?: number, sourceStart?: number, sourceEnd?: number): number {
    if (!(target instanceof Uint8Array)) throw invalidArgType("target", "an instance of Buffer or Uint8Array", target);
    const ts = targetStart ?? 0, te = targetEnd ?? target.length, ss = sourceStart ?? 0, se = sourceEnd ?? this.length;
    if (ts < 0 || ts > target.length) throw outOfRange("targetStart", `>= 0 && <= ${target.length}`, ts);
    if (te < 0 || te > target.length) throw outOfRange("targetEnd", `>= 0 && <= ${target.length}`, te);
    if (ss < 0 || ss > this.length) throw outOfRange("sourceStart", `>= 0 && <= ${this.length}`, ss);
    if (se < 0 || se > this.length) throw outOfRange("sourceEnd", `>= 0 && <= ${this.length}`, se);
    if (ss >= se) return ts >= te ? 0 : -1;
    if (ts >= te) return 1;
    return __tsn2_bytes_cmp(this, ss, se, target, ts, te);
  }
  copy(target: Uint8Array, targetStart?: number, sourceStart?: number, sourceEnd?: number): number {
    const ts = targetStart === undefined ? 0 : Math.trunc(Number(targetStart));
    const ss = sourceStart === undefined ? 0 : Math.trunc(Number(sourceStart));
    let se = sourceEnd === undefined ? this.length : Math.trunc(Number(sourceEnd));
    if (ts < 0) throw outOfRange("targetStart", ">= 0", ts);
    if (ss < 0 || ss > this.length) throw outOfRange("sourceStart", `>= 0 && <= ${this.length}`, ss);
    if (se < 0) throw outOfRange("sourceEnd", ">= 0", se);
    if (se > this.length) se = this.length;
    if (ts >= target.length || ss >= se) return 0;
    const n = Math.min(se - ss, target.length - ts);
    return __tsn2_bytes_copy(target, ts, this, ss, ss + n);
  }
  slice(start?: number, end?: number): Buffer {
    return this.subarray(start, end);
  }
  write(s: string, offset?: number | string, length?: number | string, encoding?: string): number {
    if (typeof offset === "string") return __tsn2_buf_write(this, s, 0, this.length, encodingOrThrow(offset));
    const off = offset === undefined ? 0 : offset;
    if (off < 0 || off > this.length) throw outOfRange("offset", `>= 0 && <= ${this.length}`, off);
    let len = this.length - off;
    let enc = encoding;
    if (typeof length === "string") enc = length;
    else if (length !== undefined) {
      if (length < 0 || length > this.length) throw outOfRange("length", `>= 0 && <= ${this.length}`, length);
      len = Math.min(length, len);
    }
    return __tsn2_buf_write(this, s, off, len, enc === undefined ? "utf8" : encodingOrThrow(enc));
  }
  fill(value: string | number | Uint8Array, offset?: number | string, end?: number, encoding?: string): this {
    let o = 0, e = this.length, enc = encoding;
    if (typeof offset === "string") enc = offset;
    else {
      if (offset !== undefined) o = offset;
      if (end !== undefined) e = end;
    }
    if (o < 0 || o > this.length) throw outOfRange("offset", `>= 0 && <= ${this.length}`, o);
    if (e < 0 || e > this.length) throw outOfRange("end", `>= 0 && <= ${this.length}`, e);
    if (e <= o) return this;
    if (typeof value === "number") {
      __tsn2_ta_fill(this, value & 255, o, e);
      return this;
    }
    const pat = typeof value === "string" ? Buffer.from(value, enc) : value;
    if (pat.length === 0) {
      if (typeof value === "string" && value.length === 0) {
        __tsn2_ta_fill(this, 0, o, e);
        return this;
      }
      throw codedTypeError("ERR_INVALID_ARG_VALUE", `The argument 'value' is invalid. Received ${typeof value === "string" ? `'${value}'` : "Buffer(0)"}`);
    }
    for (let i = o; i < e; i += pat.length) __tsn2_bytes_copy(this, i, pat, 0, Math.min(pat.length, e - i));
    return this;
  }
  indexOf(value: string | number | Uint8Array, byteOffset?: number | string, encoding?: string): number {
    return bidirectionalIndexOf(this, value, byteOffset, encoding, true);
  }
  lastIndexOf(value: string | number | Uint8Array, byteOffset?: number | string, encoding?: string): number {
    return bidirectionalIndexOf(this, value, byteOffset, encoding, false);
  }
  includes(value: string | number | Uint8Array, byteOffset?: number | string, encoding?: string): boolean {
    return this.indexOf(value, byteOffset, encoding) !== -1;
  }
  swap16(): this {
    if (this.length % 2 !== 0) throw codedError("ERR_INVALID_BUFFER_SIZE", "Buffer size must be a multiple of 16-bits");
    for (let i = 0; i < this.length; i += 2) swap(this, i, i + 1);
    return this;
  }
  swap32(): this {
    if (this.length % 4 !== 0) throw codedError("ERR_INVALID_BUFFER_SIZE", "Buffer size must be a multiple of 32-bits");
    for (let i = 0; i < this.length; i += 4) {
      swap(this, i, i + 3);
      swap(this, i + 1, i + 2);
    }
    return this;
  }
  swap64(): this {
    if (this.length % 8 !== 0) throw codedError("ERR_INVALID_BUFFER_SIZE", "Buffer size must be a multiple of 64-bits");
    for (let i = 0; i < this.length; i += 8) for (let k = 0; k < 4; k++) swap(this, i + k, i + 7 - k);
    return this;
  }
  hexSlice(s?: number, e?: number): string {
    return __tsn2_buf_to_string(this, "hex", s ?? 0, e ?? this.length);
  }
  utf8Slice(s?: number, e?: number): string {
    return __tsn2_buf_to_string(this, "utf8", s ?? 0, e ?? this.length);
  }
  latin1Slice(s?: number, e?: number): string {
    return __tsn2_buf_to_string(this, "latin1", s ?? 0, e ?? this.length);
  }
  base64Slice(s?: number, e?: number): string {
    return __tsn2_buf_to_string(this, "base64", s ?? 0, e ?? this.length);
  }
  asciiSlice(s?: number, e?: number): string {
    return __tsn2_buf_to_string(this, "ascii", s ?? 0, e ?? this.length);
  }
  utf8Write(s: string, o?: number, l?: number): number {
    return this.write(s, o, l, "utf8");
  }

  // ---- numbers (lib/internal/buffer.js): offset checks, then a little/big-endian access ----
  readUInt8(o: number = 0): number { return rd(this, o, 1, 1, false); }
  readUint8(o: number = 0): number { return rd(this, o, 1, 1, false); }
  readInt8(o: number = 0): number { return rd(this, o, 1, 0, false); }
  readUInt16LE(o: number = 0): number { return rd(this, o, 2, 4, true); }
  readUint16LE(o: number = 0): number { return rd(this, o, 2, 4, true); }
  readUInt16BE(o: number = 0): number { return rd(this, o, 2, 4, false); }
  readUint16BE(o: number = 0): number { return rd(this, o, 2, 4, false); }
  readInt16LE(o: number = 0): number { return rd(this, o, 2, 3, true); }
  readInt16BE(o: number = 0): number { return rd(this, o, 2, 3, false); }
  readUInt32LE(o: number = 0): number { return rd(this, o, 4, 6, true); }
  readUint32LE(o: number = 0): number { return rd(this, o, 4, 6, true); }
  readUInt32BE(o: number = 0): number { return rd(this, o, 4, 6, false); }
  readUint32BE(o: number = 0): number { return rd(this, o, 4, 6, false); }
  readInt32LE(o: number = 0): number { return rd(this, o, 4, 5, true); }
  readInt32BE(o: number = 0): number { return rd(this, o, 4, 5, false); }
  readFloatLE(o: number = 0): number { return rd(this, o, 4, 7, true); }
  readFloatBE(o: number = 0): number { return rd(this, o, 4, 7, false); }
  readDoubleLE(o: number = 0): number { return rd(this, o, 8, 8, true); }
  readDoubleBE(o: number = 0): number { return rd(this, o, 8, 8, false); }
  readBigInt64LE(o: number = 0): bigint { return rd(this, o, 8, 9, true); }
  readBigInt64BE(o: number = 0): bigint { return rd(this, o, 8, 9, false); }
  readBigUInt64LE(o: number = 0): bigint { return rd(this, o, 8, 10, true); }
  readBigUInt64BE(o: number = 0): bigint { return rd(this, o, 8, 10, false); }
  readBigUint64LE(o: number = 0): bigint { return rd(this, o, 8, 10, true); }
  readBigUint64BE(o: number = 0): bigint { return rd(this, o, 8, 10, false); }
  writeUInt8(v: number, o: number = 0): number { return wr(this, v, o, 1, 1, false, 0, 255); }
  writeUint8(v: number, o: number = 0): number { return wr(this, v, o, 1, 1, false, 0, 255); }
  writeInt8(v: number, o: number = 0): number { return wr(this, v, o, 1, 0, false, -128, 127); }
  writeUInt16LE(v: number, o: number = 0): number { return wr(this, v, o, 2, 4, true, 0, 65535); }
  writeUint16LE(v: number, o: number = 0): number { return wr(this, v, o, 2, 4, true, 0, 65535); }
  writeUInt16BE(v: number, o: number = 0): number { return wr(this, v, o, 2, 4, false, 0, 65535); }
  writeUint16BE(v: number, o: number = 0): number { return wr(this, v, o, 2, 4, false, 0, 65535); }
  writeInt16LE(v: number, o: number = 0): number { return wr(this, v, o, 2, 3, true, -32768, 32767); }
  writeInt16BE(v: number, o: number = 0): number { return wr(this, v, o, 2, 3, false, -32768, 32767); }
  writeUInt32LE(v: number, o: number = 0): number { return wr(this, v, o, 4, 6, true, 0, 4294967295); }
  writeUint32LE(v: number, o: number = 0): number { return wr(this, v, o, 4, 6, true, 0, 4294967295); }
  writeUInt32BE(v: number, o: number = 0): number { return wr(this, v, o, 4, 6, false, 0, 4294967295); }
  writeUint32BE(v: number, o: number = 0): number { return wr(this, v, o, 4, 6, false, 0, 4294967295); }
  writeInt32LE(v: number, o: number = 0): number { return wr(this, v, o, 4, 5, true, -2147483648, 2147483647); }
  writeInt32BE(v: number, o: number = 0): number { return wr(this, v, o, 4, 5, false, -2147483648, 2147483647); }
  writeFloatLE(v: number, o: number = 0): number { return wr(this, v, o, 4, 7, true, -Infinity, Infinity); }
  writeFloatBE(v: number, o: number = 0): number { return wr(this, v, o, 4, 7, false, -Infinity, Infinity); }
  writeDoubleLE(v: number, o: number = 0): number { return wr(this, v, o, 8, 8, true, -Infinity, Infinity); }
  writeDoubleBE(v: number, o: number = 0): number { return wr(this, v, o, 8, 8, false, -Infinity, Infinity); }
  writeBigInt64LE(v: bigint, o: number = 0): number { return wrBig(this, v, o, 9, true); }
  writeBigInt64BE(v: bigint, o: number = 0): number { return wrBig(this, v, o, 9, false); }
  writeBigUInt64LE(v: bigint, o: number = 0): number { return wrBig(this, v, o, 10, true); }
  writeBigUInt64BE(v: bigint, o: number = 0): number { return wrBig(this, v, o, 10, false); }
  writeBigUint64LE(v: bigint, o: number = 0): number { return wrBig(this, v, o, 10, true); }
  writeBigUint64BE(v: bigint, o: number = 0): number { return wrBig(this, v, o, 10, false); }
}

function swap(b: Buffer, i: number, j: number): void {
  const t = b[i];
  b[i] = b[j];
  b[j] = t;
}

function checkOffset(b: Buffer, o: unknown, size: number): number {
  if (typeof o !== "number") throw invalidArgType("offset", "number", o);
  if (!Number.isInteger(o)) throw outOfRange("offset", "an integer", o);
  if (b.length - size < 0) throw codedRangeError("ERR_BUFFER_OUT_OF_BOUNDS", "Attempt to access memory outside buffer bounds");
  if (o < 0 || o > b.length - size) throw outOfRange("offset", `>= 0 and <= ${b.length - size}`, o);
  return o;
}
function rd(b: Buffer, o: unknown, size: number, ek: number, le: boolean): any {
  return __tsn2_dv_get(b, checkOffset(b, o, size), ek, le);
}
function wr(b: Buffer, v: unknown, o: unknown, size: number, ek: number, le: boolean, min: number, max: number): number {
  const n = Number(v);
  if (ek < 7 && (n > max || n < min)) {
    // Node's checkInt: the power form only above 4 bytes
    const range = size > 4 && min === 0 ? `>= 0 and < 2 ** ${size * 8}` : size > 4 ? `>= -(2 ** ${size * 8 - 1}) and < 2 ** ${size * 8 - 1}` : `>= ${min} and <= ${max}`;
    throw outOfRange("value", range, v);
  }
  const off = checkOffset(b, o, size);
  __tsn2_dv_set(b, off, ek, n, le);
  return off + size;
}
function wrBig(b: Buffer, v: bigint, o: unknown, ek: number, le: boolean): number {
  const off = checkOffset(b, o, 8);
  __tsn2_dv_set(b, off, ek, v, le);
  return off + 8;
}

function bidirectionalIndexOf(buf: Buffer, val: string | number | Uint8Array, byteOffset: number | string | undefined, encoding: string | undefined, dir: boolean): number {
  let off = 0;
  let enc = encoding;
  if (typeof byteOffset === "string") {
    enc = byteOffset;
    off = dir ? 0 : buf.length;
  } else if (byteOffset === undefined) off = dir ? 0 : buf.length;
  else {
    off = Math.trunc(+byteOffset);
    if (off !== off) off = dir ? 0 : buf.length;
    if (off < 0) off = buf.length + off;
  }
  let needle: Uint8Array;
  if (typeof val === "number") {
    needle = Buffer.from([val & 255]);
  } else if (typeof val === "string") {
    needle = Buffer.from(val, enc);
  } else if (val instanceof Uint8Array) {
    needle = val;
  } else throw invalidArgType("value", "number, string, Buffer, or Uint8Array", val);
  if (needle.length === 0 && typeof val !== "number") {
    if (dir) return off > buf.length ? buf.length : off < 0 ? 0 : off;
    return off > buf.length ? buf.length : off;
  }
  return __tsn2_bytes_index(buf, needle, off, dir);
}

export function isUtf8(input: unknown): boolean {
  const s = __tsn2_buf_to_string(input, "utf8-strict", 0, (input as any).byteLength);
  return s !== "\u0000￿";
}
export function isAscii(input: unknown): boolean {
  const b = input as Uint8Array;
  for (let i = 0; i < b.length; i++) if (b[i] > 127) return false;
  return true;
}
export function atob(s: string): string {
  return Buffer.from(String(s), "base64").toString("latin1");
}
export function btoa(s: string): string {
  return Buffer.from(String(s), "latin1").toString("base64");
}

// Node's Buffer.allocUnsafeSlow is an ordinary function: cbor-x calls it with `new` (the object it returns is the result)
Object.defineProperty(Buffer, "allocUnsafeSlow", {
  value: function allocUnsafeSlow(size: number): Buffer {
    return __tsn2_ta_alloc_unsafe(Buffer, Math.trunc(checkSize(size)));
  },
  writable: true,
  enumerable: true,
  configurable: true,
});
// Node's Buffer is a function, not a class: Buffer(x) without `new` (deprecated; safer-buffer, older packages) constructs
__tsn2_class_callable(Buffer);
// its static methods are enumerable, as the properties of Node's Buffer function are (safer-buffer copies them with for-in)
__tsn2_statics_enum(Buffer);

export const SlowBuffer = Buffer;

// Node's FastBuffer, the class Buffers are made by: new FastBuffer(arrayBuffer, byteOffset, length) | (length). Its prototype
// is Buffer's; programs reach it as Buffer[Symbol.species].
function FastBuffer(a?: any, b?: any, c?: any): Buffer {
  if (new.target === undefined) throw new TypeError("Class constructor FastBuffer cannot be invoked without 'new'");
  return new.target === FastBuffer ? new Buffer(a, b, c) : Reflect.construct(Buffer, [a, b, c], new.target as any);
}
FastBuffer.prototype = Buffer.prototype;
Object.defineProperty(Buffer, Symbol.species, {
  configurable: true,
  enumerable: false,
  get() {
    return FastBuffer;
  },
});
// buffer.resolveObjectURL(url): the Blob that URL.createObjectURL registered under a blob:nodedata: URL. v2 has no
// URL.createObjectURL, so no URL names a Blob: undefined for every input (after Node's string conversion)
export function resolveObjectURL(url: unknown): undefined {
  void `${url}`;
  return undefined;
}
export { bytesPerElement };
// buffer.Blob / buffer.File are the globals (lib/node/internal/blob.ts)
import { Blob, File } from "./internal/blob.ts";
export { Blob, File };
// the byte classes are globals implemented here (src/nodelib.rs GLOBALS maps them to this module)
export { ArrayBuffer, SharedArrayBuffer, Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array, DataView, TextEncoder, TextDecoder } from "./internal/bytes.ts";
export default { Buffer: Buffer, SlowBuffer: SlowBuffer, kMaxLength: kMaxLength, kStringMaxLength: kStringMaxLength, constants: constants, INSPECT_MAX_BYTES: INSPECT_MAX_BYTES, isUtf8: isUtf8, isAscii: isAscii, atob: atob, btoa: btoa, resolveObjectURL: resolveObjectURL, Blob: Blob, File: File };
// the globals this module implements (nodelib::GLOBALS) on the global object
defineGlobalAccessor("Buffer", Buffer);
defineGlobal("atob", atob, true);
defineGlobal("btoa", btoa, true);
