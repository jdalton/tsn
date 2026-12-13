// Tests awaiting a throwing async step inside an async function: try/catch captures the error message, degrades gracefully, and continues running the remaining batches.
interface Batch11 {
  id: string;
  units: number;
  price: number;
}

function charge11(batch: Batch11): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (batch.units > 3) {
        reject(new Error("超量:" + batch.id));
        return;
      }
      resolve(batch.units * batch.price);
    }, 0);
  });
}

function messageOf11(e: unknown): string {
  if (e instanceof Error) {
    return e.message;
  }
  return String(e);
}

async function settleAll11(batches: Batch11[]): Promise<void> {
  let total = 0;
  let ok = 0;
  let bad = 0;
  const failed: string[] = [];
  for (const batch of batches) {
    try {
      const amount = await charge11(batch);
      ok++;
      total += amount;
      console.log("批次", batch.id, "成功", amount, "累计", total);
    } catch (e) {
      bad++;
      failed.push(batch.id);
      const msg = messageOf11(e);
      const fallback = batch.units * 100;
      total += fallback;
      console.log("批次", batch.id, "失败", msg, "降级", fallback, "累计", total);
    }
  }
  console.log("成功", ok, "失败", bad, "总额", total);
  console.log("失败批次", failed.length === 0 ? "无" : failed.join(","));
  console.log("恢复结果", bad === failed.length ? "全部已降级" : "存在遗漏");
}

async function main11(): Promise<void> {
  const batches: Batch11[] = [
    { id: "B-01", units: 2, price: 350 },
    { id: "B-02", units: 5, price: 200 },
    { id: "B-03", units: 1, price: 990 },
    { id: "B-04", units: 4, price: 120 },
    { id: "B-05", units: 3, price: 410 },
  ];
  console.log("待处理批次", batches.length);
  await settleAll11(batches);
  console.log("流程结束");
}

main11();
