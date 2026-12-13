// Tests distinguishing abort(reason) cancellation reasons: cancel tasks with a string and an Error respectively, and after narrowing signal.reason's type print different messages.
interface CancelCase {
  label: string;
  result: string;
  reason: string;
}

function sleep22(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}
function waitStep22(ms: number, signal: AbortSignal): Promise<boolean> {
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

async function loadReport(name: string, signal: AbortSignal): Promise<string> {
  const ok = await waitStep22(5, signal);
  if (!ok || signal.aborted) {
    return "报告[" + name + "]已取消";
  }
  return "报告[" + name + "]完成";
}

function describeReason(signal: AbortSignal): string {
  if (!signal.aborted) {
    return "未取消无原因";
  }
  const reason: unknown = signal.reason;
  if (typeof reason === "string") {
    return "文本原因<" + reason + ">";
  }
  if (reason instanceof Error) {
    return "错误原因<" + reason.name + ":" + reason.message + ">";
  }
  return "其它原因";
}

async function cancelByText(): Promise<CancelCase> {
  const controller = new AbortController();
  const task = loadReport("月度销售", controller.signal);
  await Promise.resolve();
  controller.abort("上游超时");
  const result = await task;
  const reason = describeReason(controller.signal);
  console.log("字符串取消 ->", result, "|", reason);
  return { label: "文本", result, reason };
}

async function cancelByError(): Promise<CancelCase> {
  const controller = new AbortController();
  const task = loadReport("库存盘点", controller.signal);
  await Promise.resolve();
  controller.abort(new Error("权限不足"));
  const result = await task;
  const reason = describeReason(controller.signal);
  console.log("Error 取消 ->", result, "|", reason);
  return { label: "错误", result, reason };
}

async function main22(): Promise<void> {
  const cases: CancelCase[] = [];
  cases.push(await cancelByText());
  cases.push(await cancelByError());

  const controller = new AbortController();
  const third = await loadReport("财务对账", controller.signal);
  console.log("未取消 ->", third, "|", describeReason(controller.signal));
  cases.push({ label: "正常", result: third, reason: describeReason(controller.signal) });

  const early = new AbortController();
  early.abort("任务创建前已取消");
  const fourth = await loadReport("补录", early.signal);
  console.log("预先取消 ->", fourth, "|", describeReason(early.signal));
  cases.push({ label: "预取消", result: fourth, reason: describeReason(early.signal) });

  let cancelled = 0;
  let completed = 0;
  let textReasons = 0;
  let errorReasons = 0;
  const lines: string[] = [];
  for (const item of cases) {
    if (item.result.indexOf("已取消") >= 0) {
      cancelled++;
    } else {
      completed++;
    }
    if (item.reason.indexOf("文本原因") === 0) {
      textReasons++;
    }
    if (item.reason.indexOf("错误原因") === 0) {
      errorReasons++;
    }
    lines.push(item.label + "=" + item.reason);
  }
  console.log("汇总 完成", completed, "取消", cancelled, "文本原因", textReasons, "错误原因", errorReasons);
  console.log("逐条原因", lines.join(" ; "));
}

main22();
