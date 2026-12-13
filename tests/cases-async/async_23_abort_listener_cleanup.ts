// Tests multiple tasks sharing one signal's abort listeners: callbacks fire in registration order, count the firings and their order, and demonstrate a finished task cleaning up its listener.
interface TaskResult {
  id: string;
  ok: boolean;
}

function waitStep23(ms: number, signal: AbortSignal): Promise<boolean> {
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

const triggerOrder: string[] = [];
let registered = 0;
let removed = 0;

function attach(signal: AbortSignal, id: string): () => void {
  registered++;
  const listener = (): void => {
    triggerOrder.push(id);
    console.log("abort 回调触发", id, "第" + triggerOrder.length + "个");
  };
  signal.addEventListener("abort", listener);
  return (): void => {
    signal.removeEventListener("abort", listener);
    removed++;
  };
}

async function runTask(id: string, ms: number, signal: AbortSignal): Promise<TaskResult> {
  const detach = attach(signal, id);
  const ok = await waitStep23(ms, signal);
  if (!ok || signal.aborted) {
    console.log("任务", id, "因取消结束");
    return { id, ok: false };
  }
  detach();
  console.log("任务", id, "正常完成并清理监听");
  return { id, ok: true };
}

async function main23(): Promise<void> {
  const controller = new AbortController();
  const first = runTask("A", 1, controller.signal);
  const second = runTask("B", 4, controller.signal);
  const third = runTask("C", 5, controller.signal);

  const a = await first;
  console.log("取消前 A 已完成 =", a.ok, "已注册监听", registered, "已移除", removed);
  controller.abort();
  const b = await second;
  const c = await third;

  console.log("取消后 aborted =", controller.signal.aborted);
  console.log("任务结果 A", a.ok, "B", b.ok, "C", c.ok);
  console.log("触发顺序", triggerOrder.join(">"), "触发次数", triggerOrder.length);
  console.log("监听统计 注册", registered, "移除", removed, "仍在等待", registered - removed);
  console.log("取消后是否还有回调", triggerOrder.length === 2 ? "两个待办任务各一次" : "异常");
}

main23();
