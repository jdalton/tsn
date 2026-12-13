// Tests the ordering of a serial task queue: dequeue and process by number one at a time, print the number after each, and output the full trace once the queue is empty.
interface QueueEntry {
  id: number;
  name: string;
  units: number;
}

const orderQueue: QueueEntry[] = [];
const queueTrace: string[] = [];

function queueMark(tag: string): void {
  queueTrace.push(tag);
  console.log("step", queueTrace.length, tag);
}

function processQueueItem(item: QueueEntry): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      const value = item.units * 7;
      resolve(value);
    }, 1);
  });
}

async function drainQueue(): Promise<number> {
  let total = 0;
  while (orderQueue.length > 0) {
    const item = orderQueue.shift();
    if (item === undefined) {
      break;
    }
    queueMark("dequeue:" + item.id + ":" + item.name);
    const value = await processQueueItem(item);
    total += value;
    queueMark("done:" + item.id + ":" + value);
  }
  queueMark("queue-empty");
  return total;
}

async function queueMain(): Promise<void> {
  const names: string[] = ["入库", "盘点", "出库"];
  for (let i = 0; i < names.length; i++) {
    orderQueue.push({ id: i + 1, name: names[i], units: i + 2 });
  }
  queueMark("queue-size:" + orderQueue.length);
  const total = await drainQueue();
  console.log("trace " + queueTrace.join(">"));
  console.log("processed " + names.length + " total " + total + " left " + orderQueue.length);
  console.log("serial " + queueTrace.filter((tag) => tag.startsWith("done:")).length);
}

queueMain();
