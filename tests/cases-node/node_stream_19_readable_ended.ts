// Ported from Node v24.21.0 test/parallel/test-stream-readable-ended.js (MIT).
// (The "basic" block checks Object.hasOwn(Readable.prototype, 'readableEnded'); prototypes are not values in tsn, left out.)
import { Readable } from "node:stream";

// event
{
  const readable = new Readable();

  readable._read = () => {
    // The state ended should start in false.
    console.log("_read", readable.readableEnded);
    readable.push("asd");
    console.log("after push", readable.readableEnded);
    readable.push(null);
    console.log("after push null", readable.readableEnded);
  };

  readable.on("end", () => {
    console.log("end", readable.readableEnded);
  });

  readable.on("data", () => {
    console.log("data", readable.readableEnded);
  });
}

// Verifies no `error` triggered on multiple .push(null) invocations
{
  const readable = new Readable();

  readable.on("readable", () => { readable.read(); });
  readable.on("error", () => console.log("UNEXPECTED error"));
  readable.on("end", () => console.log("end 2"));

  readable.push("a");
  readable.push(null);
  readable.push(null);
}
