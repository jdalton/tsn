// Tests error counting for async tasks: a batch mixes in failures, each handled with try/catch, bucketed by error type.
interface ErrorJob {
  id: string;
  kind: string;
  amount: number;
}

class ValidationError extends Error {
  code: number;
  constructor(message: string, code: number) {
    super(message);
    this.name = "ValidationError";
    this.code = code;
  }
}

class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimeoutError";
  }
}

function runJob(job: ErrorJob, delay: number): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (job.kind === "missing") {
        reject(new ValidationError(job.id + " 缺少字段", 404));
      } else if (job.kind === "timeout") {
        reject(new TimeoutError(job.id + " 处理超时"));
      } else if (job.kind === "overflow") {
        reject(new RangeError(job.id + " 数值溢出"));
      } else {
        resolve(job.amount * 2);
      }
    }, delay);
  });
}

async function mainErrorStats(): Promise<void> {
  const jobs: ErrorJob[] = [
    { id: "J1", kind: "ok", amount: 12 },
    { id: "J2", kind: "missing", amount: 5 },
    { id: "J3", kind: "ok", amount: 30 },
    { id: "J4", kind: "timeout", amount: 8 },
    { id: "J5", kind: "overflow", amount: 900 },
    { id: "J6", kind: "ok", amount: 7 },
    { id: "J7", kind: "missing", amount: 3 },
    { id: "J8", kind: "ok", amount: 21 },
  ];
  let validationErrors = 0;
  let timeoutErrors = 0;
  let otherErrors = 0;
  let succeeded = 0;
  let total = 0;
  const messages: string[] = [];
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    try {
      const value = await runJob(job, i % 5);
      succeeded++;
      total += value;
      console.log("任务", job.id, "成功", "结果", value);
    } catch (error: unknown) {
      if (error instanceof ValidationError) {
        validationErrors++;
        console.log("任务", job.id, "校验失败", error.code, error.message);
      } else if (error instanceof TimeoutError) {
        timeoutErrors++;
        console.log("任务", job.id, "超时", error.message);
      } else {
        otherErrors++;
        const text = error instanceof Error ? error.message : String(error);
        console.log("任务", job.id, "其它错误", text);
      }
      if (error instanceof Error) messages.push(error.name);
    }
  }
  console.log("成功", succeeded, "失败", jobs.length - succeeded, "结果合计", total);
  console.log("错误分桶 校验", validationErrors, "超时", timeoutErrors, "其它", otherErrors);
  console.log("错误名称", messages.join(","));
  console.log("全部处理完成", succeeded + validationErrors + timeoutErrors + otherErrors === jobs.length);
}

mainErrorStats();
