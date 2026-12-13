// process.stdout's internal stream state (a WriteStream created while the process module initializes).
import { Writable } from "node:stream";
const o: Writable = process.stdout;
const ws = (o as any)._writableState;
console.log(ws.decodeStrings, ws.objectMode, ws.constructed, ws.emitClose);
