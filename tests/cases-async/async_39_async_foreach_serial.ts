// Tests the difference between a manual serial forEach and firing everything first: print the start order, completion order and results of both styles.
interface SeqJob {
  id: string;
  cost: number;
}

function work(job: SeqJob, delay: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => resolve(job.cost * 10 + 7), delay);
  });
}

async function serialRun(jobs: SeqJob[]): Promise<number> {
  console.log("串行开始");
  let total = 0;
  for (const job of jobs) {
    console.log("serial 启动", job.id);
    const value = await work(job, 1);
    total += value;
    console.log("serial 完成", job.id, value);
  }
  console.log("串行结束");
  return total;
}

async function parallelRun(jobs: SeqJob[]): Promise<number> {
  console.log("并行开始");
  const tasks: Promise<number>[] = [];
  for (let i = 0; i < jobs.length; i++) {
    console.log("parallel 启动", jobs[i].id);
    tasks.push(work(jobs[i], i + 1));
  }
  const values = await Promise.all(tasks);
  let total = 0;
  for (let i = 0; i < values.length; i++) {
    total += values[i];
    console.log("parallel 完成", jobs[i].id, values[i]);
  }
  console.log("并行结束");
  return total;
}

async function mainForeachSerial(): Promise<void> {
  const jobs: SeqJob[] = [
    { id: "A", cost: 3 },
    { id: "B", cost: 5 },
    { id: "C", cost: 2 },
    { id: "D", cost: 8 },
  ];
  const serialTotal = await serialRun(jobs);
  const parallelTotal = await parallelRun(jobs);
  console.log("串行合计", serialTotal, "并行合计", parallelTotal);
  console.log("两种写法合计一致", serialTotal === parallelTotal);
  console.log("串行打印为启动完成交错，并行打印为先启动后统一完成");
}

mainForeachSerial();
