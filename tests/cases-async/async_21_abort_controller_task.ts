// Tests AbortController canceling a long task simulated with setTimeout: after a mid-stream abort the task returns early, compared with a task that runs to completion.
interface JobResult {
  id: string;
  finished: number;
  total: number;
  cancelled: boolean;
}

function waitStep21(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined = undefined;
    const onAbort = (): void => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      signal.removeEventListener("abort", onAbort);
      resolve(false);
    };
    timer = setTimeout(() => {
      timer = undefined;
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    signal.addEventListener("abort", onAbort);
  });
}

async function runJob(
  id: string,
  steps: number,
  signal: AbortSignal,
  onProgress?: (finished: number) => void,
): Promise<JobResult> {
  let finished = 0;
  for (let step = 1; step <= steps; step++) {
    const ok = await waitStep21(2, signal);
    if (!ok || signal.aborted) {
      console.log("任务", id, "在第" + step + "步收到取消，提前返回");
      return { id, finished, total: steps, cancelled: true };
    }
    finished++;
    console.log("任务", id, "完成步骤", finished + "/" + steps);
    if (onProgress !== undefined) {
      onProgress(finished);
    }
  }
  return { id, finished, total: steps, cancelled: false };
}

async function main21(): Promise<void> {
  const controller = new AbortController();
  let firstDone = false;
  const pending = runJob("导入", 4, controller.signal, (finished) => {
    if (finished === 1 && !firstDone) {
      firstDone = true;
      console.log("取消前 aborted =", controller.signal.aborted);
      controller.abort();
    }
  });
  const stopped = await pending;
  console.log("取消后 aborted =", controller.signal.aborted);
  console.log("导入结果 完成", stopped.finished + "/" + stopped.total, "已取消", stopped.cancelled);

  const other = new AbortController();
  const completed = await runJob("导出", 3, other.signal);
  console.log("导出结果 完成", completed.finished + "/" + completed.total, "已取消", completed.cancelled);

  const reused = await runJob("同步", 2, controller.signal);
  console.log("复用已取消信号 完成", reused.finished + "/" + reused.total, "已取消", reused.cancelled);

  const finishedJobs = completed.cancelled ? 0 : 1;
  const cancelledJobs = stopped.cancelled && reused.cancelled ? 2 : 0;
  console.log("汇总 正常结束", finishedJobs, "被取消", cancelledJobs);
  console.log("信号状态 已取消", controller.signal.aborted, "新信号", other.signal.aborted);
}

main21();
