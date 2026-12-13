// Tests a class's async methods: a queue class enqueues with addTask, and drain() consumes serially, printing progress, accumulated amount and average.
interface QueueItem15 {
  id: string;
  units: number;
  rate: number;
}

function pause15(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

class TaskQueue15 {
  private pending: QueueItem15[] = [];
  private done = 0;
  private amount = 0;

  addTask(item: QueueItem15): number {
    this.pending.push(item);
    return this.pending.length;
  }

  get size(): number {
    return this.pending.length;
  }

  get processed(): number {
    return this.done;
  }

  get total(): number {
    return this.amount;
  }

  async runOne(item: QueueItem15): Promise<number> {
    await pause15(item.units % 3);
    const value = item.units * item.rate;
    this.done++;
    this.amount += value;
    return value;
  }

  async drain(): Promise<void> {
    while (this.pending.length > 0) {
      const item = this.pending.shift();
      if (item === undefined) {
        break;
      }
      const value = await this.runOne(item);
      console.log("完成", item.id, "金额", value, "累计", this.amount, "剩余", this.pending.length);
    }
    console.log("本轮清空", "已处理", this.done, "队列长度", this.size);
  }
}

async function main15(): Promise<void> {
  const queue = new TaskQueue15();
  const items: QueueItem15[] = [
    { id: "T-1", units: 2, rate: 300 },
    { id: "T-2", units: 4, rate: 150 },
    { id: "T-3", units: 1, rate: 900 },
    { id: "T-4", units: 5, rate: 110 },
  ];
  for (const item of items) {
    const length = queue.addTask(item);
    console.log("入队", item.id, "当前长度", length);
  }
  await queue.drain();

  queue.addTask({ id: "T-5", units: 3, rate: 260 });
  queue.addTask({ id: "T-6", units: 2, rate: 480 });
  console.log("追加后长度", queue.size);
  await queue.drain();

  console.log("总计金额", queue.total, "处理个数", queue.processed);
  console.log("平均每单", Math.floor(queue.total / queue.processed), "队列剩余", queue.size);
}

main15();
