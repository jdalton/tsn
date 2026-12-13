// process.stdin / stdout / stderr as streams (Node 24's lib/internal/bootstrap/switches/is_main_thread.js
// createWritableStdioStream / getStdout / getStderr / getStdin, and lib/internal/fs/sync_write_stream.js), chosen by the
// descriptor's type like Node: a terminal → tty.WriteStream / tty.ReadStream, a file → SyncWriteStream / fs.ReadStream, a
// pipe or socket → net.Socket, anything else → a dummy stream.
// Loaded on demand (src/nodelib.rs ON_DEMAND: a source file uses stdin, or stdout / stderr other than through
// .write / .isTTY / .fd); programs without it keep process.ts's plain write objects and never compile node:stream / net.
// Each stream is made on its first access (process.ts getters, as Node's); every write of stdout / stderr is synchronous and comes
// after what console.log buffered, so the program's output keeps its order.
import { Readable, Writable } from "./streams.ts";
import type { StreamCallback } from "./streams.ts";
import { Socket, guessHandleType } from "./net.ts";
import { ReadStream as TtyReadStream, WriteStream as TtyWriteStream } from "../tty.ts";
import { ReadStream as FsReadStream } from "./fs_streams.ts";
import { uvError } from "./fdstream.ts";
import { Buffer } from "../buffer.ts";
import { __setStdio } from "../process.ts";

declare function __tsn2_stdio_write(fd: number, view: unknown): number;
declare function __tsn2_fd_close(fd: number): number;

// internal/fs/sync_write_stream.js: writeSync per chunk
export class SyncWriteStream extends Writable {
  fd: number | null;
  autoClose: boolean;
  constructor(fd: number, options?: { autoClose?: boolean }) {
    super({ autoDestroy: true });
    this.fd = fd;
    (this as any).readable = false;
    this.autoClose = options === undefined || options.autoClose === undefined ? true : options.autoClose;
  }
  _write(chunk: unknown, encoding: string, cb: StreamCallback): boolean {
    const b = typeof chunk === "string" ? Buffer.from(chunk, encoding as BufferEncoding) : (chunk as Buffer);
    const r = __tsn2_stdio_write(this.fd as number, b);
    if (r < 0) {
      cb(uvError(-r, "write"));
      return true;
    }
    cb();
    return true;
  }
  _destroy(err: Error | null, cb: StreamCallback): void {
    if (this.fd === null) {
      cb(err);
      return;
    }
    if (this.autoClose) __tsn2_fd_close(this.fd);
    this.fd = null;
    cb(err);
  }
  destroySoon(err?: Error | null, cb?: StreamCallback): this {
    this.destroy(err, cb);
    return this;
  }
}

function createWritableStdioStream(fd: number): any {
  let stream: any;
  switch (guessHandleType(fd)) {
    case "TTY": {
      stream = new TtyWriteStream(fd);
      stream._type = "tty";
      break;
    }
    case "FILE": {
      stream = new SyncWriteStream(fd, { autoClose: false });
      stream._type = "fs";
      break;
    }
    case "PIPE":
    case "TCP": {
      stream = new Socket({ fd: fd, readable: false, writable: true });
      stream._type = "pipe";
      break;
    }
    default: {
      // a dummy black-hole output
      stream = new Writable({
        write(buf: unknown, enc: string, cb: StreamCallback): void {
          cb();
        },
      });
    }
  }
  stream.fd = fd;
  stream._isStdio = true;
  return stream;
}

// stdout / stderr are never really destroyed (dummyDestroy): 'close' is still emitted so finished / pipeline work
function makeStdout(fd: number): any {
  const stream = createWritableStdioStream(fd);
  stream.destroySoon = stream.destroy;
  stream._destroy = (err: Error | null, cb: StreamCallback): void => {
    cb(err);
    stream._undestroy();
    if (!stream._writableState.emitClose) {
      process.nextTick(() => {
        stream.emit("close");
      });
    }
  };
  if (stream.isTTY) {
    process.on("SIGWINCH", () => stream._refreshSize());
  }
  return stream;
}

function makeStdin(): any {
  const fd = 0;
  let stdin: any;
  switch (guessHandleType(fd)) {
    case "TTY": {
      stdin = new TtyReadStream(fd);
      break;
    }
    case "FILE": {
      stdin = new FsReadStream(null, { fd: fd, autoClose: false });
      break;
    }
    case "PIPE":
    case "TCP": {
      stdin = new Socket({ fd: fd, readable: true, writable: false, manualStart: true });
      // Make sure the stdin can't be `.end()`-ed
      stdin._writableState.ended = true;
      break;
    }
    default: {
      // a dummy contentless input
      stdin = new Readable({ read(): void {} });
      stdin.push(null);
    }
  }
  stdin.fd = fd;
  // `stdin` starts out life in a paused state: put the handle in the not-reading state
  if (stdin._handle && stdin._handle.readStop) {
    stdin._handle.reading = false;
    stdin._readableState.reading = false;
    stdin._handle.readStop();
  }
  // If the user calls stdin.pause(), then we need to stop reading once the stream implementation does so (one nextTick
  // later), so that the process can close down.
  const onpause = (): void => {
    if (!stdin._handle) return;
    if (stdin._handle.reading && !stdin.readableFlowing) {
      stdin._readableState.reading = false;
      stdin._handle.reading = false;
      stdin._handle.readStop();
    }
  };
  stdin.on("pause", () => {
    process.nextTick(onpause);
  });
  return stdin;
}

__setStdio((fd: number): unknown => (fd === 0 ? makeStdin() : makeStdout(fd)));
