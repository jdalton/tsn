// The small module-level helpers added after the first batch: buffer.isAscii and the deprecated buffer.atob / btoa aliases, and
// readline's terminal control functions (cursorTo / moveCursor / clearLine / clearScreenDown, which write ANSI escapes to the
// stream they are given).
import { isAscii, atob, btoa } from "node:buffer";
import { cursorTo, moveCursor, clearLine, clearScreenDown } from "node:readline";

// ---- buffer ----
console.log("isAscii:", isAscii(Buffer.alloc(0)), isAscii(Buffer.from("hello")), isAscii(Buffer.from("héllo")), isAscii(Buffer.from([0, 127])));
console.log("isAscii bytes:", isAscii(new Uint8Array([1, 2, 3]).buffer), isAscii(Buffer.from([0x80])));
console.log("atob:", atob("aGVsbG8="), atob("aGVsbG8"), atob("aGVs bG8="), JSON.stringify(atob("")));
console.log("btoa:", btoa("hi"), btoa(""), btoa("é"), btoa("\u0000\u00ff"));

// ---- readline terminal control (writes ANSI escapes to the stream: here process.stdout, whose bytes are compared) ----
console.log("cursorTo:", cursorTo(process.stdout, 5), cursorTo(process.stdout, 0, 2));
console.log("moveCursor:", moveCursor(process.stdout, -2, 1), moveCursor(process.stdout, 3, 0), moveCursor(process.stdout, 0, -1), moveCursor(process.stdout, 0, 0));
console.log("clear:", clearLine(process.stdout, 0), clearLine(process.stdout, 1), clearLine(process.stdout, -1), clearScreenDown(process.stdout));
console.log("done");
