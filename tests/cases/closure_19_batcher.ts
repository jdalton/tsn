// Test a batch collector: the closure buffers data, invokes the callback when the threshold is reached, and flush processes the remaining data.
type FlushSink = (items: number[]) => void;

interface Batcher {
  push: (n: number) => number;
  flush: () => number;
  pending: () => number;
  batches: () => number;
  sinkCalls: () => number;
}

function makeBatcher(limit: number, sink: FlushSink): Batcher {
  const buffer: number[] = [];
  let batches = 0;
  let sinkCalls = 0;
  const deliver = (): number => {
    const size = buffer.length;
    if (size === 0) return 0;
    sink(buffer);
    sinkCalls++;
    batches++;
    buffer.length = 0;
    return size;
  };
  return {
    push: (n: number): number => {
      buffer.push(n);
      if (buffer.length >= limit) return deliver();
      return 0;
    },
    flush: (): number => deliver(),
    pending: (): number => buffer.length,
    batches: (): number => batches,
    sinkCalls: (): number => sinkCalls,
  };
}

let total = 0;
let maxBatch = 0;
let flushSum = 0;
const sizes: number[] = [];
const sink: FlushSink = (items: number[]): void => {
  if (items.length > maxBatch) maxBatch = items.length;
  for (const v of items) {
    total += v;
    flushSum += v;
  }
  sizes.push(items.length);
};

const batcher = makeBatcher(5, sink);
let pushed = 0;
let delivered = 0;
for (let i = 1; i <= 23; i++) {
  const value = i * 3;
  pushed += value;
  delivered += batcher.push(value);
}
const pendingBefore = batcher.pending();
const tail = batcher.flush();
delivered += tail;
console.log("total", total, "pushed", pushed, "delivered", delivered);
console.log("sizes", sizes.join(","), "maxBatch", maxBatch);
console.log("batches", batcher.batches(), "sinks", batcher.sinkCalls());
console.log("pendingBefore", pendingBefore, "tail", tail, "consistent", total === pushed);
