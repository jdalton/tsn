// Ported from Node v24.21.0 test/parallel/test-stream-pipe-multiple-pipes.js (MIT).
import * as stream from "node:stream";

const readable = new stream.Readable({
  read: () => {},
});

const writables: stream.Writable[] = [];
const outputs: Buffer[][] = [];

for (let i = 0; i < 5; i++) {
  const output: Buffer[] = [];
  const target = new stream.Writable({
    write: (chunk, encoding, callback) => {
      output.push(chunk);
      callback();
    },
  });
  outputs.push(output);

  target.on("pipe", () => console.log("pipe", i));
  readable.pipe(target);

  writables.push(target);
}

const input = Buffer.from([1, 2, 3, 4, 5]);

readable.push(input);

function show(): string {
  return outputs.map((o) => o.map((b) => b.toString("hex")).join("+")).join(" ");
}

// The pipe() calls will postpone emission of the 'resume' event using nextTick,
// so no data will be available to the writable streams until then.
process.nextTick(() => {
  console.log("tick", show());
  for (let i = 0; i < writables.length; i++) {
    const target = writables[i];
    target.on("unpipe", () => console.log("unpipe", i));
    readable.unpipe(target);
  }

  readable.push("something else"); // This does not get through.
  readable.push(null);
  readable.resume(); // Make sure the 'end' event gets emitted.
});

readable.on("end", () => {
  console.log("end", show());
});
