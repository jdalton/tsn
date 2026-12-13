// Test callback functions: batch processing hands each result back to the caller via a callback, which aggregates them.
type ResultSink = (id: number, value: number, ok: boolean) => void;
type Worker = (n: number) => number;

function runBatch(count: number, worker: Worker, sink: ResultSink): number {
  let calls = 0;
  for (let i = 0; i < count; i++) {
    const value = worker(i + 1);
    sink(i + 1, value, value % 5 !== 0);
    calls++;
  }
  return calls;
}

let sum = 0;
let okCount = 0;
let failCount = 0;
let max = 0;
let lastId = 0;
const sink: ResultSink = (id: number, value: number, ok: boolean): void => {
  lastId = id;
  if (value > max) max = value;
  if (ok) {
    sum += value;
    okCount++;
  } else {
    failCount++;
  }
};

let calls = 0;
calls += runBatch(20, (n: number): number => n * n, sink);
calls += runBatch(15, (n: number): number => n * 3 + 1, sink);
calls += runBatch(10, (n: number): number => 100 - n * 2, sink);

console.log("calls", calls, "last", lastId);
console.log("sum", sum, "ok", okCount, "fail", failCount, "max", max);
console.log("balanced", okCount + failCount === calls);
