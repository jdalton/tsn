// Test field initializers: each queue instance gets its own array, config and function fields.
class JobQueue {
  name: string;
  items: string[] = [];
  attempts: number = 0;
  maxAttempts: number = 3;
  retryBudget: number = this.maxAttempts * 2;
  paused: boolean = false;
  tags: string[] = ["default"];
  handler: (item: string) => number = (item) => item.length;
  processed: number = 0;
  weight: number = 0;

  constructor(name: string, maxAttempts: number) {
    this.name = name;
    this.maxAttempts = maxAttempts;
    this.retryBudget = maxAttempts * 2;
  }

  enqueue(item: string): number {
    this.items.push(item);
    return this.items.length;
  }

  runOne(): number {
    if (this.paused || this.items.length === 0) return 0;
    const item = this.items.shift();
    if (item === undefined) return 0;
    while (this.attempts < this.maxAttempts) {
      this.attempts += 1;
      const w = this.handler(item);
      if (w > 0) {
        this.weight += w;
        this.processed += 1;
        return w;
      }
    }
    return -1;
  }
}

const queues: JobQueue[] = [new JobQueue("fast", 2), new JobQueue("slow", 4)];
console.log("fresh", queues[0].items.length, queues[1].items.length, queues[0].maxAttempts, queues[1].maxAttempts);
for (let i = 0; i < 9; i++) queues[0].enqueue("job-" + i + "-" + (i % 4));
for (let i = 0; i < 5; i++) queues[1].enqueue("");
queues[1].paused = true;
let done = 0;
let failed = 0;
for (let round = 0; round < 8; round++) {
  for (const q of queues) {
    const r = q.runOne();
    if (r > 0) done += 1;
    else if (r < 0) failed += 1;
  }
}
console.log("queued", queues[0].items.length, queues[1].items.length, "paused", queues[1].paused);
console.log("done", done, "failed", failed, "processed", queues[0].processed, queues[1].processed);
console.log("weight", queues[0].weight, queues[1].weight, "budget", queues[0].retryBudget, queues[1].retryBudget);
console.log("tags", queues[0].tags.length, queues[1].tags[0], "attempts", queues[0].attempts, queues[1].attempts);
