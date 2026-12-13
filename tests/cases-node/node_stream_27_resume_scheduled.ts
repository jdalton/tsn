// Ported from Node v24.21.0 test/parallel/test-stream-readable-resumeScheduled.js (MIT).
// Testing Readable Stream resumeScheduled state
import { Readable, Writable } from "node:stream";

function rs(r: Readable): boolean {
  return (r as any)._readableState.resumeScheduled;
}

{
  // pipe() test case
  const r = new Readable({ read() {} });
  const w = new Writable();

  // resumeScheduled should start = `false`.
  console.log("pipe start", rs(r));

  // Calling pipe() should change the state value = true.
  r.pipe(w);
  console.log("after pipe", rs(r));

  process.nextTick(() => {
    console.log("pipe tick", rs(r));
  });
}

{
  // 'data' listener test case
  const r = new Readable({ read() {} });

  // resumeScheduled should start = `false`.
  console.log("data start", rs(r));

  r.push(Buffer.from([1, 2, 3]));

  // Adding 'data' listener should change the state value
  r.on("data", () => {
    console.log("on data", rs(r));
  });
  console.log("after on data", rs(r));

  process.nextTick(() => {
    console.log("data tick", rs(r));
  });
}

{
  // resume() test case
  const r = new Readable({ read() {} });

  // resumeScheduled should start = `false`.
  console.log("resume start", rs(r));

  // Calling resume() should change the state value.
  r.resume();
  console.log("after resume", rs(r));

  r.on("resume", () => {
    // The state value should be `false` again
    console.log("on resume", rs(r));
  });

  process.nextTick(() => {
    console.log("resume tick", rs(r));
  });
}
