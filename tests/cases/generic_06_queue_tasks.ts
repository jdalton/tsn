// Testing generic containers: Queue<T> enqueue/dequeue; run several batches of tasks and aggregate the processed results.
class Queue<T> {
  private items: T[] = [];
  private head: number = 0;
  enqueue(value: T): void {
    this.items.push(value);
  }
  dequeue(): T | null {
    if (this.head >= this.items.length) return null;
    const value = this.items[this.head];
    this.head++;
    if (this.head > 32 && this.head * 2 >= this.items.length) {
      this.compact();
    }
    return value;
  }
  peek(): T | null {
    return this.head >= this.items.length ? null : this.items[this.head];
  }
  size(): number {
    return this.items.length - this.head;
  }
  isEmpty(): boolean {
    return this.head >= this.items.length;
  }
  private compact(): void {
    const rest: T[] = [];
    for (let i = this.head; i < this.items.length; i++) {
      rest.push(this.items[i]);
    }
    this.items = rest;
    this.head = 0;
  }
}

interface Task {
  cost: number;
  weight: number;
}
function makeTasks(count: number): Task[] {
  const tasks: Task[] = [];
  for (let i = 0; i < count; i++) {
    tasks.push({ cost: (i * 7) % 23, weight: 1 + (i % 4) });
  }
  return tasks;
}

function drainQueue<T>(queue: Queue<T>): T[] {
  const out: T[] = [];
  while (!queue.isEmpty()) {
    const value = queue.dequeue();
    if (value === null) break;
    out.push(value);
  }
  return out;
}

const tasks = makeTasks(180);
const queue = new Queue<Task>();
let weighted = 0;
let maxCost = 0;
let rounds = 0;
for (let i = 0; i < tasks.length; i++) {
  queue.enqueue(tasks[i]);
  if (i % 3 === 2) {
    const task = queue.dequeue();
    if (task !== null) {
      weighted += task.cost * task.weight;
      if (task.cost > maxCost) maxCost = task.cost;
    }
    rounds++;
  }
}
const rest = drainQueue(queue);
let restSum = 0;
for (const task of rest) restSum += task.cost;
console.log("tasks", tasks.length, "rounds", rounds, "rest", rest.length);
console.log("weighted", weighted, "maxCost", maxCost, "restSum", restSum);
console.log("drained", queue.size() === 0, "peek", queue.peek() === null);
