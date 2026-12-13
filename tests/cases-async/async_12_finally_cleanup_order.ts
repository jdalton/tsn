// Tests the execution order of try/catch/finally in async: finally runs only after the await; print the numbered order of enter/success/cleanup and count the cleanups.
interface Job12 {
  id: string;
  units: number;
  broken: boolean;
}

let step12 = 0;
let cleanups12 = 0;

function mark12(tag: string): void {
  step12++;
  console.log("步骤" + step12 + " " + tag);
}

function work12(job: Job12): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (job.broken) {
        reject(new Error("作业失败:" + job.id));
        return;
      }
      resolve(job.units * 7);
    }, 0);
  });
}

async function release12(job: Job12): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      mark12("释放资源 " + job.id);
      resolve();
    }, 0);
  });
}

async function runJob12(job: Job12): Promise<number> {
  let result = 0;
  mark12("进入 " + job.id);
  try {
    const value = await work12(job);
    result = value;
    mark12("成功 " + job.id + " 值 " + value);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    mark12("捕获 " + msg);
    result = -1;
  } finally {
    cleanups12++;
    await release12(job);
    mark12("清理 " + job.id + " 第" + cleanups12 + "次");
  }
  mark12("返回 " + job.id + " 结果 " + result);
  return result;
}

async function main12(): Promise<void> {
  const jobs: Job12[] = [
    { id: "J-1", units: 3, broken: false },
    { id: "J-2", units: 5, broken: true },
    { id: "J-3", units: 2, broken: false },
  ];
  let sum = 0;
  for (const job of jobs) {
    sum += await runJob12(job);
  }
  console.log("清理次数", cleanups12, "有效作业", jobs.length - 1);
  console.log("结果合计", sum, "步骤总数", step12);
}

main12();
