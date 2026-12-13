// Tests a cross-file generic priority queue: queue provides the queue class, worker processes tasks, and main enqueues, dequeues and prints the execution order.
import type { Task } from "./types.ts";
import { Priority, isUrgent, labelFor } from "./types.ts";
import { PriorityQueue } from "./queue.ts";
import { describeTask, estimateCost, execute } from "./worker.ts";

const tasks: Task[] = [
  { id: "t01", name: "backup", priority: Priority.Low, payload: 40 },
  { id: "t02", name: "deploy", priority: Priority.Critical, payload: 3 },
  { id: "t03", name: "test", priority: Priority.Normal, payload: 12 },
  { id: "t04", name: "compile", priority: Priority.High, payload: 6 },
  { id: "t05", name: "test", priority: Priority.High, payload: 8 },
  { id: "t06", name: "backup", priority: Priority.Normal, payload: 25 },
  { id: "t07", name: "deploy", priority: Priority.High, payload: 2 },
  { id: "t08", name: "compile", priority: Priority.Critical, payload: 4 },
  { id: "t09", name: "audit", priority: Priority.Normal, payload: 1 },
  { id: "t10", name: "test", priority: Priority.Low, payload: 5 },
];

const queue = new PriorityQueue<Task>();
console.log("=== 任务队列 ===");
for (const task of tasks) {
  queue.enqueue(task, task.priority);
  console.log("入队 " + describeTask(task) + " 队列长度 " + queue.size());
}

console.log("-- 队列顺序 --");
const order: Task[] = queue.drain();
for (let i = 0; i < order.length; i++) {
  const task = order[i];
  console.log("#" + (i + 1) + " " + task.id + " " + task.name + " " + labelFor(task.priority));
}

console.log("-- 执行 --");
let okCount = 0;
let failCount = 0;
let totalCost = 0;
let urgentCount = 0;
for (const task of order) {
  const result = execute(task);
  totalCost += estimateCost(task);
  if (result.ok) okCount += 1;
  else failCount += 1;
  if (isUrgent(task)) urgentCount += 1;
  console.log(result.taskId + " [" + (result.ok ? "成功" : "失败") + "] " + result.detail);
}

console.log("----------");
console.log("任务总数 " + tasks.length + " 成功 " + okCount + " 失败 " + failCount);
console.log("紧急任务 " + urgentCount + " 总成本 " + totalCost);
console.log("队列是否为空 " + queue.isEmpty() + " 剩余长度 " + queue.size());

queue.enqueue(tasks[0], tasks[0].priority);
queue.enqueue(tasks[1], tasks[1].priority);
console.log("重新入队后 队首 " + (queue.peek() === null ? "无" : queue.peek()?.id));
const one = queue.dequeue();
console.log("出队一次 " + (one === null ? "无" : one.id) + " 剩余 " + queue.size());
