// Ported from Node v24.21.0 test/parallel/test-stream-finished.js (MIT): blocks on readable / writable / transform
// streams, premature close, errors, cleanup, and stream/promises' finished.
import { Writable, Readable, Transform, finished, PassThrough } from "node:stream";
import { finished as finishedP } from "node:stream/promises";

function code(err: unknown): string {
  return String((err as NodeJS.ErrnoException).code);
}

{
  const rs = new Readable({
    read() {},
  });

  finished(rs, (err) => {
    console.log("readable finished", err === undefined || err === null);
  });

  rs.push(null);
  rs.resume();
}

{
  const ws = new Writable({
    write(data, enc, cb) {
      cb();
    },
  });

  finished(ws, (err) => {
    console.log("writable finished", err === undefined || err === null);
  });

  ws.end();
}

{
  const tr = new Transform({
    transform(data, enc, cb) {
      cb();
    },
  });

  let finish = false;
  let ended = false;

  tr.on("end", () => {
    ended = true;
  });

  tr.on("finish", () => {
    finish = true;
  });

  finished(tr, (err) => {
    console.log("transform finished", err === undefined || err === null, finish, ended);
  });

  tr.end();
  tr.resume();
}

{
  // premature close of a readable
  const rs = new Readable({ read() {} });
  finished(rs, (err) => {
    console.log("premature", code(err), (err as Error).message);
  });
  rs.destroy();
}

{
  // error
  const rs = new Readable({ read() {} });
  finished(rs, (err) => {
    console.log("errored", (err as Error).message);
  });
  rs.destroy(new Error("boom"));
}

{
  // cleanup: after cleanup the callback is not called
  const ws = new Writable({ write(data, enc, cb) { cb(); } });
  const cleanup = finished(ws, () => console.log("UNEXPECTED after cleanup"));
  cleanup();
  ws.end();
  ws.on("finish", () => console.log("finish after cleanup"));
}

{
  // finished on an already finished stream
  const pt = new PassThrough();
  pt.end();
  pt.resume();
  pt.on("close", () => {
    finished(pt, (err) => console.log("already finished", err === undefined || err === null));
  });
}

async function promises(): Promise<void> {
  const rs = new Readable({ read() {} });
  rs.push("x");
  rs.push(null);
  rs.resume();
  await finishedP(rs);
  console.log("promise finished");
  const bad = new Readable({ read() {} });
  bad.destroy(new Error("nope"));
  try {
    await finishedP(bad);
  } catch (e) {
    console.log("promise rejected", (e as Error).message);
  }
}
promises();
