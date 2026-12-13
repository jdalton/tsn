// readline's cursor helpers (Node lib/internal/readline/callbacks.js): ANSI escapes written to the stream
import { codedError } from "./errors.ts";
import { validateFunction } from "./validators.ts";

type Listener = (...args: any[]) => void;
type OutputStream = { write(s: string, cb?: Listener): unknown };

function done(stream: OutputStream, text: string, cb?: Listener): boolean {
  if (text.length === 0) {
    if (typeof cb === "function") process.nextTick(cb, null);
    return true;
  }
  return stream.write(text, cb) as boolean;
}
export function cursorTo(stream: OutputStream, x: number, y?: unknown, callback?: Listener): boolean {
  if (callback !== undefined) validateFunction(callback, "callback");
  let cb = callback;
  let yy = y;
  if (typeof y === "function") {
    cb = y as Listener;
    yy = undefined;
  }
  if (Number.isNaN(x)) throw codedError("ERR_INVALID_ARG_VALUE", `The argument 'x' is invalid. Received NaN`);
  if (Number.isNaN(yy as number)) throw codedError("ERR_INVALID_ARG_VALUE", `The argument 'y' is invalid. Received NaN`);
  if (stream === null || stream === undefined || (typeof x !== "number" && typeof yy !== "number")) {
    if (typeof cb === "function") process.nextTick(cb, null);
    return true;
  }
  const data = typeof yy !== "number" ? `\u001b[${x + 1}G` : `\u001b[${(yy as number) + 1};${x + 1}H`;
  return done(stream, data, cb);
}
export function moveCursor(stream: OutputStream, dx: number, dy: number, callback?: Listener): boolean {
  if (callback !== undefined) validateFunction(callback, "callback");
  if (stream === null || stream === undefined || !(dx || dy)) {
    if (typeof callback === "function") process.nextTick(callback, null);
    return true;
  }
  let data = "";
  if (dx < 0) data += `\u001b[${-dx}D`;
  else if (dx > 0) data += `\u001b[${dx}C`;
  if (dy < 0) data += `\u001b[${-dy}A`;
  else if (dy > 0) data += `\u001b[${dy}B`;
  return done(stream, data, callback);
}
export function clearLine(stream: OutputStream, dir: number, callback?: Listener): boolean {
  if (callback !== undefined) validateFunction(callback, "callback");
  if (stream === null || stream === undefined) {
    if (typeof callback === "function") process.nextTick(callback, null);
    return true;
  }
  const type = dir < 0 ? "\u001b[1K" : dir > 0 ? "\u001b[0K" : "\u001b[2K";
  return done(stream, type, callback);
}
export function clearScreenDown(stream: OutputStream, callback?: Listener): boolean {
  if (callback !== undefined) validateFunction(callback, "callback");
  if (stream === null || stream === undefined) {
    if (typeof callback === "function") process.nextTick(callback, null);
    return true;
  }
  return done(stream, "\u001b[0J", callback);
}
