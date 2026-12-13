// Tests concurrent mapping executed in batches: each batch is processed in parallel with Promise.all, with increasing delays within the batch; print each batch's result and timing-independent summary stats.
interface Item {
  sku: string;
  qty: number;
  unit: number;
}

const items: Item[] = [
  { sku: "S-01", qty: 2, unit: 40 },
  { sku: "S-02", qty: 5, unit: 18 },
  { sku: "S-03", qty: 1, unit: 240 },
  { sku: "S-04", qty: 4, unit: 55 },
  { sku: "S-05", qty: 3, unit: 90 },
  { sku: "S-06", qty: 7, unit: 12 },
  { sku: "S-07", qty: 2, unit: 130 },
  { sku: "S-08", qty: 6, unit: 25 },
  { sku: "S-09", qty: 1, unit: 310 },
];

function sleep27(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function scoreOne(item: Item, delay: number): Promise<number> {
  await sleep27(delay);
  const amount = item.qty * item.unit;
  console.log("单项完成", item.sku, "延时档", delay, "金额", amount);
  return amount;
}

async function runBatch(batch: Item[], batchNo: number): Promise<number> {
  const tasks: Promise<number>[] = [];
  for (let i = 0; i < batch.length; i++) {
    tasks.push(scoreOne(batch[i], i + 1));
  }
  const values = await Promise.all(tasks);
  const parts: string[] = [];
  let sum = 0;
  for (let i = 0; i < batch.length; i++) {
    parts.push(batch[i].sku + "=" + values[i]);
    sum += values[i];
  }
  console.log("批次", batchNo, "完成", parts.join(","), "批合计", sum);
  return sum;
}

async function main27(): Promise<void> {
  const batchSize = 3;
  let batchNo = 0;
  let total = 0;
  let biggest = -1;
  let biggestSku = "";
  let allValues = 0;

  for (let start = 0; start < items.length; start += batchSize) {
    batchNo++;
    const batch = items.slice(start, start + batchSize);
    const sum = await runBatch(batch, batchNo);
    total += sum;
    for (const item of batch) {
      const amount = item.qty * item.unit;
      allValues += amount;
      if (amount > biggest) {
        biggest = amount;
        biggestSku = item.sku;
      }
    }
    console.log("进度", batchNo * batchSize >= items.length ? "最后一批" : "继续下一批", "累计", total);
  }

  const count = items.length;
  console.log("汇总 商品", count, "批次", batchNo, "总额", total);
  console.log("校验 逐项合计", allValues, "一致", allValues === total);
  console.log("最大单笔", biggestSku, biggest, "平均", Math.floor(total / count));
  console.log("批次上限", batchSize, "总批次", batchNo, "已处理", count);
}

main27();
