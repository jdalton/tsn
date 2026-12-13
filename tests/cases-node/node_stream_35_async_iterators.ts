// Ported from Node v24.21.0 test/parallel/test-stream-readable-async-iterators.js (MIT): reading with for await,
// errors thrown out of the loop, breaking out destroys the stream, objectMode, Readable.from.
import { Readable } from "node:stream";

async function tests(): Promise<void> {
  {
    const readable = new Readable({ objectMode: true, read() {} });
    readable.push(0);
    readable.push(1);
    readable.push(null);

    const result: number[] = [];
    for await (const d of readable) {
      result.push(d as number);
    }
    console.log("read all", result.join(","));
  }

  {
    const max = 5;
    let readed = 0;
    let received = 0;
    const readable = new Readable({
      objectMode: true,
      read() {
        this.push("hello");
        if (++readed === max) {
          this.push(null);
        }
      },
    });

    for await (const k of readable) {
      received++;
      if (k !== "hello") console.log("FAIL", k);
    }
    console.log("received", received);
  }

  {
    const readable = new Readable({
      read() {},
    });
    readable.push("x");
    process.nextTick(() => readable.destroy(new Error("kaboom")));
    let chunks = 0;
    try {
      for await (const d of readable) {
        chunks++;
      }
      console.log("UNEXPECTED no error");
    } catch (err) {
      console.log("caught", (err as Error).message, chunks);
    }
  }

  {
    const readable = new Readable({ objectMode: true, read() {} });
    for (let i = 0; i < 5; i++) readable.push(i);
    let seen = 0;
    for await (const d of readable) {
      seen++;
      if (seen === 2) break;
    }
    console.log("break", seen, readable.destroyed);
  }

  {
    const r = Readable.from(["a", "b", "c"]);
    let s = "";
    for await (const chunk of r) s += chunk;
    console.log("from", s);
  }
}
tests();
