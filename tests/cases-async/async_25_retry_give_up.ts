// Tests the fallback after retries are exhausted: an async submission keeps failing; once the limit is reached a fallback result is returned and the failures are counted.
interface Delivery {
  id: string;
  ok: boolean;
  note: string;
}

class QueueError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "QueueError";
    this.status = status;
  }
}

function sleep25(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

let submitCalls = 0;

async function submitOnce(orderId: string): Promise<string> {
  submitCalls++;
  const call = submitCalls;
  await sleep25(1);
  if (call <= 4) {
    throw new QueueError("远端队列拒绝 " + orderId + " 第" + call + "次", 503);
  }
  return "远端接收 " + orderId;
}

async function submitWithRetry(orderId: string, maxTries: number): Promise<Delivery> {
  let failures = 0;
  let lastNote = "无";
  for (let round = 1; round <= maxTries; round++) {
    try {
      const note = await submitOnce(orderId);
      console.log("订单", orderId, "第" + round + "次提交成功", note);
      return { id: orderId, ok: true, note };
    } catch (error) {
      failures++;
      const msg = error instanceof Error ? error.message : String(error);
      const status = error instanceof QueueError ? error.status : 0;
      lastNote = msg + " status=" + status;
      console.log("订单", orderId, "第" + round + "次提交失败", lastNote);
    }
  }
  console.log("订单", orderId, "重试耗尽，转入兜底队列，失败", failures, "次");
  return { id: orderId, ok: false, note: "兜底:" + lastNote };
}

async function main25(): Promise<void> {
  const first = await submitWithRetry("ORD-01", 3);
  console.log("订单", first.id, "结果", first.ok ? "远端成功" : "本地兜底", "备注", first.note);

  const second = await submitWithRetry("ORD-02", 4);
  console.log("订单", second.id, "结果", second.ok ? "远端成功" : "本地兜底", "备注", second.note);

  const deliveries: Delivery[] = [first, second];
  let localFallback = 0;
  let remoteOk = 0;
  let failedTries = 0;
  for (const delivery of deliveries) {
    if (delivery.ok) {
      remoteOk++;
    } else {
      localFallback++;
    }
  }
  failedTries = submitCalls - remoteOk;
  console.log("汇总 提交调用", submitCalls, "远端成功", remoteOk, "兜底", localFallback);
  console.log("失败尝试合计", failedTries, "兜底订单", first.id);
  console.log("兜底备注长度", first.note.length, "成功备注长度", second.note.length);
}

main25();
