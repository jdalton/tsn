// Tests scheduling async tasks in priority batches: each batch is processed with Promise.all, printing the batch contents and accumulated workload.
interface BatchTask {
  id: string;
  priority: number;
  units: number;
}

interface Batch {
  priority: number;
  tasks: BatchTask[];
}

function groupByPriority(tasks: BatchTask[]): Batch[] {
  const priorities: number[] = [];
  for (const task of tasks) {
    if (!priorities.includes(task.priority)) priorities.push(task.priority);
  }
  priorities.sort((a, b) => b - a);
  const batches: Batch[] = [];
  for (const priority of priorities) {
    const group: BatchTask[] = [];
    for (const task of tasks) {
      if (task.priority === priority) group.push(task);
    }
    batches.push({ priority, tasks: group });
  }
  return batches;
}

function processTask(task: BatchTask, delay: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => resolve(task.units * task.priority), delay);
  });
}

async function runBatches(batches: Batch[]): Promise<void> {
  let cumulative = 0;
  let batchNo = 0;
  for (const batch of batches) {
    batchNo++;
    const ids: string[] = [];
    const jobs: Promise<number>[] = [];
    for (let i = 0; i < batch.tasks.length; i++) {
      ids.push(batch.tasks[i].id);
      jobs.push(processTask(batch.tasks[i], i));
    }
    const weight = await Promise.all(jobs);
    let batchSum = 0;
    for (const value of weight) batchSum += value;
    cumulative += batchSum;
    console.log("第", batchNo, "批 优先级", batch.priority, "任务", ids.join(","), "批工作量", batchSum, "累计", cumulative);
  }
  console.log("批次总数", batches.length, "累计工作量", cumulative);
}

async function mainSchedulerBatches(): Promise<void> {
  const tasks: BatchTask[] = [
    { id: "T1", priority: 3, units: 4 },
    { id: "T2", priority: 1, units: 9 },
    { id: "T3", priority: 3, units: 2 },
    { id: "T4", priority: 2, units: 5 },
    { id: "T5", priority: 1, units: 3 },
    { id: "T6", priority: 2, units: 7 },
    { id: "T7", priority: 3, units: 1 },
  ];
  const batches = groupByPriority(tasks);
  for (const batch of batches) {
    const ids: string[] = [];
    for (const task of batch.tasks) ids.push(task.id);
    console.log("准备批次 优先级", batch.priority, "数量", batch.tasks.length, "任务", ids.join(","));
  }
  await runBatches(batches);
  console.log("调度结束");
}

mainSchedulerBatches();
