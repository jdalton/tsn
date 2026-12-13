// Tests the start and completion order of multiple tasks inside Promise.all: delays increase, and completion order is determined by the values.
interface AllBatchJob {
  id: string;
  delay: number;
  units: number;
}

let batchSeq = 0;
const batchTrail: string[] = [];

function batchMark(text: string): void {
  batchSeq++;
  batchTrail.push(batchSeq + " " + text);
  console.log("步骤 " + batchSeq + " " + text);
}

function batchWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A single batch: first synchronously print the start, then complete according to each delay.
async function runOneBatch(task: AllBatchJob): Promise<number> {
  batchMark("任务启动 " + task.id + " 延时 " + task.delay);
  await batchWait(task.delay);
  const amount = task.units * 10;
  batchMark("任务完成 " + task.id + " 金额 " + amount);
  return amount;
}

async function runAllBatches(): Promise<void> {
  batchMark("同步准备任务清单");
  const tasks: AllBatchJob[] = [
    { id: "T0", delay: 0, units: 3 },
    { id: "T1", delay: 1, units: 5 },
    { id: "T2", delay: 2, units: 2 },
  ];
  batchMark("同步段结束，一次性发起 " + tasks.length + " 个任务");

  const pending: Promise<number>[] = [];
  for (const task of tasks) {
    pending.push(runOneBatch(task));
  }

  const results = await Promise.all(pending);
  batchMark("Promise.all 完成，结果个数 " + results.length);
  let total = 0;
  for (let i = 0; i < results.length; i++) {
    total += results[i];
  }
  batchMark("all 之后累加完成");

  console.log("批次数", tasks.length, "合计", total, "步骤总数", batchSeq);
  console.log("最大金额", results[1]);
  console.log("顺序", batchTrail.join(">"));
}

runAllBatches();
