// Tests a batch scheduler: first accumulate requests into a batch, then process the batch's tasks concurrently (increasing delays), printing the number at each batch's end.
interface BatchWorkItem {
  id: string;
  cost: number;
}

interface WorkBatch {
  index: number;
  items: BatchWorkItem[];
}

const schedulerTrace: string[] = [];

function schedulerMark(tag: string): void {
  schedulerTrace.push(tag);
  console.log("step", schedulerTrace.length, tag);
}

function runBatchOne(req: BatchWorkItem, slot: number): Promise<number> {
  schedulerMark("task-start:" + req.id + ":" + slot);
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      const value = req.cost * 2 + slot;
      schedulerMark("task-finish:" + req.id + ":" + value);
      resolve(value);
    }, slot);
  });
}

async function processWorkBatch(batch: WorkBatch): Promise<number> {
  schedulerMark("batch-open:" + batch.index + ":" + batch.items.length);
  const values = await Promise.all(batch.items.map((item, slot) => runBatchOne(item, slot)));
  let sum = 0;
  for (const value of values) {
    sum += value;
  }
  schedulerMark("batch-close:" + batch.index + ":" + sum);
  return sum;
}

async function schedulerMain(): Promise<void> {
  const requests: BatchWorkItem[] = [];
  const costs: number[] = [11, 7, 19, 5, 13, 3];
  for (let i = 0; i < costs.length; i++) {
    requests.push({ id: "R" + (i + 1), cost: costs[i] });
  }
  const batches: WorkBatch[] = [];
  for (let i = 0; i < requests.length; i += 3) {
    batches.push({ index: batches.length + 1, items: requests.slice(i, i + 3) });
  }
  schedulerMark("scheduler:start:" + batches.length);
  let total = 0;
  for (const batch of batches) {
    total += await processWorkBatch(batch);
  }
  schedulerMark("scheduler:end");
  console.log("trace " + schedulerTrace.join(">"));
  console.log("batches " + batches.length + " requests " + requests.length + " total " + total);
}

schedulerMain();
