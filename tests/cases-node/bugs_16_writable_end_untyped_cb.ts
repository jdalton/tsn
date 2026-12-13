// docs/bugs.md (w-nodet): writable.end((err) => …) with an untyped (any) callback parameter took the end(chunk) shape and threw
// ERR_INVALID_ARG_TYPE.
import { Writable } from "node:stream";
const chunks: string[] = [];
const w = new Writable({ write(chunk, _enc, cb) { chunks.push(String(chunk)); cb(); } });
w.write("a");
w.end((err: any) => { console.log("ended", err === undefined || err === null, chunks.join(",")); });
