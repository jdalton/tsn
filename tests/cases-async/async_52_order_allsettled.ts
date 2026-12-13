// Tests allSettled aggregating a batch of reconciliation tasks with increasing delays: print arrival order by completion, then aggregate in original order.
interface SettleTask {
  id: string;
  delayMs: number;
  fail: boolean;
  amount: number;
}

const settleTrace: string[] = [];

function settleMark(tag: string): void {
  settleTrace.push(tag);
  console.log("step", settleTrace.length, tag);
}

function runSettleTask(task: SettleTask): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    setTimeout(() => {
      if (task.fail) {
        settleMark("arrive:" + task.id + ":err");
        reject(new Error("渠道" + task.id + "失败"));
      } else {
        settleMark("arrive:" + task.id + ":ok");
        resolve("金额" + task.amount);
      }
    }, task.delayMs);
  });
}

async function settleMain(): Promise<void> {
  const tasks: SettleTask[] = [
    { id: "T1", delayMs: 0, fail: false, amount: 120 },
    { id: "T2", delayMs: 1, fail: true, amount: 80 },
    { id: "T3", delayMs: 2, fail: false, amount: 200 },
    { id: "T4", delayMs: 3, fail: false, amount: 60 },
    { id: "T5", delayMs: 4, fail: true, amount: 30 },
  ];
  settleMark("batch-open");
  const settled = await Promise.allSettled(tasks.map((task) => runSettleTask(task)));
  settleMark("batch-settled");
  const lines: string[] = [];
  let okCount = 0;
  let errCount = 0;
  let total = 0;
  for (let i = 0; i < settled.length; i++) {
    const item = settled[i];
    const task = tasks[i];
    if (item.status === "fulfilled") {
      okCount++;
      total += task.amount;
      lines.push(task.id + "=" + item.value);
    } else {
      errCount++;
      const reason: unknown = item.reason;
      const text = reason instanceof Error ? reason.message : String(reason);
      lines.push(task.id + "!" + text);
    }
  }
  console.log("result " + lines.join(">"));
  console.log("arrival " + settleTrace.join(">"));
  console.log("ok " + okCount + " err " + errCount + " total " + total);
}

settleMain();
